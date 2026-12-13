// End-to-end checks against a running `wrangler dev --local` (ALLOW_TEST=1 in .dev.vars).
//   npm run dev            (in another terminal)
//   npm test
// Optional: NOTEST_BASE=http://localhost:8788 runs check 11 against a second dev server
// started with ALLOW_TEST off and its own state in .wrangler/notest (see README).

import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const BASE = process.env.BASE || "http://localhost:8787";
const NOTEST_BASE = process.env.NOTEST_BASE || "";
const NOTEST_PERSIST = process.env.NOTEST_PERSIST || ".wrangler/notest";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WRANGLER = path.join(ROOT, "node_modules", "wrangler", "bin", "wrangler.js");

const WINDOW_START = Date.parse("2026-12-24T12:00:00Z");
const WINDOW_END = Date.parse("2026-12-24T15:30:00Z");
const CLOSE_AT = Date.parse("2026-12-25T16:00:00Z");
const BEFORE = iso(WINDOW_START - 1);
const AFTER_END = iso(WINDOW_END + 30 * 60_000);
const CODE_RE = /^XMAS-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{4}-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{4}$/;

const results = [];
const seen = []; // every response (status line, headers, body) for check 10
let ipCounter = 0;

function iso(ms) {
  return new Date(ms).toISOString();
}
function newIp() {
  ipCounter++;
  return `10.${(ipCounter >> 16) & 255}.${(ipCounter >> 8) & 255}.${ipCounter & 255}`;
}
function newDevice() {
  return randomUUID();
}

function check(id, name, ok, detail = "") {
  results.push({ id, name, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  [${id}] ${name}${detail ? "  -- " + detail : ""}`);
}

async function request(method, urlPath, { headers = {}, body, base = BASE } = {}) {
  const res = await fetch(base + urlPath, { method, headers, body });
  const text = await res.text();
  seen.push(`${res.status} ${JSON.stringify([...res.headers])} ${text}`);
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {}
  return { status: res.status, data, text, headers: res.headers };
}

function claim(device, { ip, now, origin, body, base } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (ip) headers["X-Test-IP"] = ip;
  if (now) headers["X-Test-Now"] = now;
  if (origin) headers["Origin"] = origin;
  return request("POST", "/claim", { headers, body: body ?? JSON.stringify({ device }), base });
}

function wrangler(args) {
  return execFileSync(process.execPath, [WRANGLER, ...args], {
    cwd: ROOT,
    env: { ...process.env, WRANGLER_SEND_METRICS: "false", NO_COLOR: "1" },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}
function sql(command) {
  const out = wrangler(["d1", "execute", "naza-xmas", "--local", "--json", "--command", command]);
  const parsed = JSON.parse(out.slice(out.indexOf("[")));
  return parsed[parsed.length - 1].results;
}
function resetDb(persistTo) {
  const extra = persistTo ? ["--persist-to", persistTo] : [];
  wrangler(["d1", "execute", "naza-xmas", "--local", ...extra, "--file=reset.sql"]);
}

async function main() {
  const health = await request("GET", "/health");
  if (health.status !== 200 || !health.data || health.data.ok !== true) {
    console.error(`Dev server not reachable at ${BASE} (got ${health.status}). Run "npm run dev" first.`);
    process.exit(2);
  }
  resetDb();

  // 1. Before the window -> early, and no release moment is chosen yet.
  {
    const r = await claim(newDevice(), { ip: newIp(), now: BEFORE });
    const meta = sql("SELECT key FROM meta");
    check(1, "before the window -> early", r.status === 200 && r.data?.result === "early" && meta.length === 0,
      `got ${r.status} ${r.text}; meta rows ${meta.length}`);
  }

  // 2. After WINDOW_END (release has passed): 5 devices/IPs -> 5 wins.
  const winners = [];
  {
    for (let i = 0; i < 5; i++) {
      const device = newDevice();
      const ip = newIp();
      const r = await claim(device, { ip, now: AFTER_END });
      winners.push({ device, ip, r });
    }
    const allWin = winners.every((w) => w.r.status === 200 && w.r.data?.result === "win" && CODE_RE.test(w.r.data.code));
    const ranks = winners.map((w) => w.r.data?.rank);
    const codes = new Set(winners.map((w) => w.r.data?.code));
    check(2, "5 distinct devices+IPs after release -> 5 wins, ranks 1-5, unique codes",
      allWin && ranks.join() === "1,2,3,4,5" && codes.size === 5,
      `ranks ${ranks.join(",")}, unique codes ${codes.size}, sample ${winners[0].r.text}`);
  }

  // 3. 6th -> gone.
  {
    const r = await claim(newDevice(), { ip: newIp(), now: AFTER_END });
    check(3, "6th claimant -> gone", r.status === 200 && r.data?.result === "gone", `got ${r.status} ${r.text}`);
  }

  // 4. Idempotency per device and per IP (both inside 10 s of the original win).
  {
    const w0 = winners[0];
    const a = await claim(w0.device, { ip: newIp(), now: AFTER_END });
    const okA = a.data?.result === "already" && a.data.code === w0.r.data.code && a.data.rank === w0.r.data.rank;
    check("4a", "winner device from a new IP -> already, same code", okA, `got ${a.text}, original ${w0.r.text}`);

    const w1 = winners[1];
    const b = await claim(newDevice(), { ip: w1.ip, now: AFTER_END });
    const okB = b.data?.result === "taken" && !("code" in b.data) && !b.text.includes(w1.r.data.code);
    check("4b", "winner IP from a new device -> taken, and the winner's code is NOT revealed", okB, `got ${b.text}, original ${w1.r.text}`);
  }

  // 6. Rate limit: same non-winner IP twice within 10 s -> slow; at +10 s allowed again.
  {
    const ip = newIp();
    const t0 = Date.parse(AFTER_END);
    const first = await claim(newDevice(), { ip, now: iso(t0) });
    const second = await claim(newDevice(), { ip, now: iso(t0 + 5_000) });
    const third = await claim(newDevice(), { ip, now: iso(t0 + 10_000) });
    check(6, "same IP twice within 10 s (non-winner) -> slow; allowed again at +10 s",
      first.data?.result === "gone" && second.data?.result === "slow" && third.data?.result === "gone",
      `results ${first.data?.result}, ${second.data?.result}, ${third.data?.result}`);
  }

  // 7. After CLOSE_AT -> closed (even for a winner); just before it is still open.
  {
    const a = await claim(newDevice(), { ip: newIp(), now: iso(CLOSE_AT) });
    const b = await claim(winners[2].device, { ip: winners[2].ip, now: iso(CLOSE_AT + 3_600_000) });
    const c = await claim(winners[2].device, { ip: winners[2].ip, now: iso(CLOSE_AT - 1) });
    check(7, "at/after CLOSE_AT -> closed (one ms before: still answers)",
      a.data?.result === "closed" && b.data?.result === "closed" && c.data?.result === "already",
      `results ${a.data?.result}, ${b.data?.result}, ${c.data?.result}`);
  }

  // 8. Invalid input -> 400 {"result":"bad"}.
  {
    const cases = [
      ["bad JSON", "{not json"],
      ["empty body", ""],
      ["JSON array", "[]"],
      ["missing device", "{}"],
      ["device not a string", JSON.stringify({ device: 12345 })],
      ["empty device", JSON.stringify({ device: "" })],
      ["device 65 chars", JSON.stringify({ device: "a".repeat(65) })],
      ["device with space", JSON.stringify({ device: "abc def" })],
      ["device with unicode", JSON.stringify({ device: "abcé" })],
      ["body over 1 KB", JSON.stringify({ device: "a", pad: "x".repeat(2000) })],
    ];
    const failures = [];
    for (const [label, body] of cases) {
      const r = await claim(null, { ip: newIp(), now: AFTER_END, body });
      if (!(r.status === 400 && r.data?.result === "bad")) failures.push(`${label}: ${r.status} ${r.text}`);
    }
    const ok64 = await claim("A-" + "b".repeat(62), { ip: newIp(), now: AFTER_END });
    if (ok64.status !== 200) failures.push(`64-char device rejected: ${ok64.status} ${ok64.text}`);
    check(8, `bad JSON / bad device -> 400 bad (${cases.length} cases; 64-char device accepted)`,
      failures.length === 0, failures.join("; "));
  }

  // 9. CORS and routing.
  {
    const allowed = "https://nazajtang.work";
    const evil = "https://evil.example";
    const pre = await request("OPTIONS", "/claim", {
      headers: { Origin: allowed, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" },
    });
    const preEvil = await request("OPTIONS", "/claim", {
      headers: { Origin: evil, "Access-Control-Request-Method": "POST" },
    });
    const postAllowed = await claim(newDevice(), { ip: newIp(), now: AFTER_END, origin: allowed });
    const postWww = await claim(newDevice(), { ip: newIp(), now: AFTER_END, origin: "https://www.nazajtang.work" });
    const postEvil = await claim(newDevice(), { ip: newIp(), now: AFTER_END, origin: evil });
    const getHealth = await request("GET", "/health", { headers: { Origin: allowed } });
    const notFound = await request("GET", "/nope");
    const wrongMethod = await request("GET", "/claim");
    const wrongMethod2 = await request("POST", "/health", { body: "{}" });

    const acao = (r) => r.headers.get("access-control-allow-origin");
    const varyOk = (r) => /\borigin\b/i.test(r.headers.get("vary") || "");
    const problems = [];
    if (!(pre.status === 204 && acao(pre) === allowed && /POST/.test(pre.headers.get("access-control-allow-methods") || "")
      && /content-type/i.test(pre.headers.get("access-control-allow-headers") || ""))) problems.push(`preflight ${pre.status} acao=${acao(pre)}`);
    if (acao(preEvil) !== null) problems.push(`evil preflight acao=${acao(preEvil)}`);
    if (acao(postAllowed) !== allowed) problems.push(`allowed POST acao=${acao(postAllowed)}`);
    if (acao(postWww) !== "https://www.nazajtang.work") problems.push(`www POST acao=${acao(postWww)}`);
    if (acao(postEvil) !== null) problems.push(`evil POST acao=${acao(postEvil)}`);
    if (postAllowed.headers.get("access-control-allow-credentials") !== null) problems.push("credentials header present");
    for (const r of [pre, preEvil, postAllowed, postEvil, getHealth, notFound]) if (!varyOk(r)) problems.push(`missing Vary: Origin on ${r.status}`);
    if (!(getHealth.status === 200 && getHealth.text === '{"ok":true}' && acao(getHealth) === allowed)) problems.push(`health ${getHealth.status} ${getHealth.text}`);
    if (notFound.status !== 404) problems.push(`unknown path ${notFound.status}`);
    if (wrongMethod.status !== 405 || wrongMethod2.status !== 405) problems.push(`wrong method ${wrongMethod.status}/${wrongMethod2.status}`);
    check(9, "CORS: allowed origins echoed, unknown origin not, Vary: Origin; 404/405 routing; /health",
      problems.length === 0, problems.join("; "));
  }

  // 5. Concurrency: fresh DB, 25 parallel claims (also the first requests of the window).
  {
    resetDb();
    const reqs = Array.from({ length: 25 }, () => claim(newDevice(), { ip: newIp(), now: AFTER_END }));
    const rs = await Promise.all(reqs);
    const wins = rs.filter((r) => r.data?.result === "win");
    const gone = rs.filter((r) => r.data?.result === "gone");
    const errors = rs.filter((r) => r.status >= 500);
    const ranks = wins.map((r) => r.data.rank).sort((a, b) => a - b);
    const codes = new Set(wins.map((r) => r.data.code));
    const dbRows = sql("SELECT COUNT(*) AS n FROM winners")[0].n;
    const metaRows = sql("SELECT COUNT(*) AS n FROM meta")[0].n;
    check(5, "25 parallel claims on a fresh DB -> exactly 5 wins (ranks 1..5), 20 gone, no 5xx, one release row",
      wins.length === 5 && gone.length === 20 && errors.length === 0 && ranks.join() === "1,2,3,4,5"
        && codes.size === 5 && dbRows === 5 && metaRows === 1,
      `wins ${wins.length}, gone ${gone.length}, 5xx ${errors.length}, ranks ${ranks.join(",")}, db rows ${dbRows}, meta rows ${metaRows}`);
  }

  // 10. Release moment: stored, inside the window, honoured, never in any response.
  {
    const meta = sql("SELECT key, value FROM meta");
    const release = Number(meta[0]?.value);
    const inside = meta.length === 1 && Number.isFinite(release) && release >= WINDOW_START && release < WINDOW_END;

    // Keep the release moment, clear winners/attempts, and probe either side of it.
    sql("DELETE FROM winners; DELETE FROM attempts;");
    let edge = "skipped (release == WINDOW_START)";
    let edgeOk = true;
    if (release > WINDOW_START) {
      const before = await claim(newDevice(), { ip: newIp(), now: iso(release - 1) });
      const at = await claim(newDevice(), { ip: newIp(), now: iso(release) });
      edgeOk = before.data?.result === "early" && at.data?.result === "win";
      edge = `release-1ms -> ${before.data?.result}, release -> ${at.data?.result}`;
    }

    const needles = Number.isFinite(release)
      ? [String(release), iso(release), String(Math.floor(release / 1000)), iso(release).slice(0, 19), "release"]
      : ["<none>"];
    const leaks = needles.filter((n) => seen.some((s) => s.includes(n)));
    check(10, "release moment stored once, inside [WINDOW_START, WINDOW_END), enforced, never in any response",
      inside && edgeOk && leaks.length === 0,
      `release ${Number.isFinite(release) ? iso(release) : "missing"}; ${edge}; scanned ${seen.length} responses, leaks: ${leaks.length ? leaks.join(",") : "none"}`);
  }

  // 11 (optional). Against a dev server with ALLOW_TEST off: X-Test-Now / X-Test-IP are ignored.
  if (NOTEST_BASE) {
    // That server runs with a window in the past, so the real clock is after the release.
    resetDb(NOTEST_PERSIST);
    const a = await claim(newDevice(), { ip: "203.0.113.1", base: NOTEST_BASE });
    const b = await claim(newDevice(), { ip: "203.0.113.2", base: NOTEST_BASE });
    const c = await claim(newDevice(), { ip: "203.0.113.3", now: "2020-01-01T00:00:00Z", base: NOTEST_BASE });
    const pre = await request("OPTIONS", "/claim", { headers: { Origin: "http://localhost:8771" }, base: NOTEST_BASE });
    const ok = a.data?.result === "win" && b.data?.result === "already" && b.data.code === a.data.code
      && c.data?.result === "already" && !/x-test/i.test(pre.headers.get("access-control-allow-headers") || "");
    check(11, "ALLOW_TEST off: X-Test-IP and X-Test-Now ignored (all three share the real IP)", ok,
      `results ${a.data?.result}, ${b.data?.result}, ${c.data?.result}`);
  }

  resetDb();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
