// naza-xmas: first WINNERS claims after a secret, randomly chosen moment win a code.

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // 31 chars, no I L O 0 1
const DEVICE_RE = /^[A-Za-z0-9-]{1,64}$/;
const RATE_MS = 10_000;
const MAX_BODY = 1024;

const FIND_WINNER_SQL =
  "SELECT rank, code, (device = ?1) AS mine FROM winners WHERE device = ?1 OR ip_hash = ?2 " +
  "ORDER BY (device = ?1) DESC, rank LIMIT 1";

// A code goes back only to the device that won it. Another device on the same network (a shared
// carrier IP, an office) is told the network already won, without ever seeing someone else's code.
function priorReply(p) {
  return p.mine ? { result: "already", code: p.code, rank: p.rank } : { result: "taken" };
}

// IPv4 as is; IPv6 by its /64 prefix, so hopping to another address in the same prefix doesn't help.
function netKey(ip) {
  if (!ip.includes(":")) return ip;
  const [head, tail = ""] = ip.split("::");
  const h = head ? head.split(":") : [], t = tail ? tail.split(":") : [];
  const full = [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t];
  return full.slice(0, 4).map((x) => parseInt(x || "0", 16).toString(16)).join(":") + "::/64";
}

// One statement, so it is atomic: the count check, the duplicate check and the
// insert can never interleave with another claim.
const CLAIM_SQL =
  "INSERT INTO winners (rank, code, ip_hash, device, created_at) " +
  "SELECT (SELECT COUNT(*) FROM winners) + 1, ?1, ?2, ?3, ?4 " +
  "WHERE (SELECT COUNT(*) FROM winners) < ?5 " +
  "AND NOT EXISTS (SELECT 1 FROM winners WHERE ip_hash = ?2 OR device = ?3)";

// Succeeds (changes = 1) only if this IP has no attempt in the last RATE_MS.
const ATTEMPT_SQL =
  "INSERT INTO attempts (ip_hash, last_at) VALUES (?1, ?2) " +
  "ON CONFLICT (ip_hash) DO UPDATE SET last_at = excluded.last_at " +
  "WHERE excluded.last_at - attempts.last_at >= ?3";

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    try {
      return await route(request, env, cors);
    } catch (err) {
      console.error("naza-xmas error:", err && err.stack ? err.stack : err);
      return json({ result: "error" }, 500, cors);
    }
  },
};

async function route(request, env, cors) {
  const { pathname } = new URL(request.url);
  const method = request.method;

  if (pathname === "/health") {
    if (method === "OPTIONS") return preflight(env, cors, "GET, OPTIONS");
    if (method !== "GET") return json({ error: "method_not_allowed" }, 405, { ...cors, Allow: "GET, OPTIONS" });
    return json({ ok: true }, 200, cors);
  }

  // Self-check: the database answers, and "key" is the same on both addresses only if both hold the same SALT
  // (a fingerprint of a long random secret; it gives nothing away).
  if (pathname === "/ready") {
    if (method !== "GET") return json({ error: "method_not_allowed" }, 405, { ...cors, Allow: "GET" });
    const cfg = config(env);
    await env.DB.prepare("SELECT COUNT(*) AS n FROM winners").first();
    return json({ ok: true, key: (await sha256hex("ready:" + cfg.salt)).slice(0, 8) }, 200, cors);
  }

  if (pathname === "/claim") {
    if (method === "OPTIONS") return preflight(env, cors, "POST, OPTIONS");
    if (method !== "POST") return json({ error: "method_not_allowed" }, 405, { ...cors, Allow: "POST, OPTIONS" });
    return json(...(await claim(request, env)), cors);
  }

  return json({ error: "not_found" }, 404, cors);
}

// Returns [body, status].
async function claim(request, env) {
  const device = await readDevice(request);
  if (!device) return [{ result: "bad" }, 400];

  const cfg = config(env);
  const testMode = env.ALLOW_TEST === "1";
  const now = (testMode && parseTime(request.headers.get("X-Test-Now"))) || Date.now();

  if (now >= cfg.closeAt) return [{ result: "closed" }, 200];
  if (now < cfg.windowStart) return [{ result: "early" }, 200];

  const ip =
    (testMode && request.headers.get("X-Test-IP")) ||
    request.headers.get("CF-Connecting-IP") ||
    "unknown";
  const ipHash = await sha256hex(cfg.salt + netKey(ip));
  const db = env.DB;

  const releaseAt = await getReleaseAt(db, cfg);

  const prior = await findWinner(db, ipHash, device);
  if (prior) return [priorReply(prior), 200];

  const attempt = await db.prepare(ATTEMPT_SQL).bind(ipHash, now, RATE_MS).run();
  if (changesOf(attempt) !== 1) return [{ result: "slow" }, 200];

  if (now < releaseAt) return [{ result: "early" }, 200];

  return [await tryWin(db, cfg, ipHash, device, now), 200];
}

async function tryWin(db, cfg, ipHash, device, now) {
  for (let i = 0; i < 3; i++) {
    const code = makeCode();
    let res;
    try {
      res = await db.prepare(CLAIM_SQL).bind(code, ipHash, device, now, cfg.winners).run();
    } catch (err) {
      if (!isConstraintError(err)) throw err;
      // Lost a race, or (astronomically unlikely) a duplicate code: re-check, else retry.
      const settled = await settle(db, cfg, ipHash, device);
      if (settled) return settled;
      continue;
    }
    if (changesOf(res) === 1) {
      const row = await db.prepare("SELECT rank FROM winners WHERE code = ?1").bind(code).first();
      return { result: "win", code, rank: row.rank };
    }
    return (await settle(db, cfg, ipHash, device)) || { result: "gone" };
  }
  return { result: "slow" };
}

async function settle(db, cfg, ipHash, device) {
  const prior = await findWinner(db, ipHash, device);
  if (prior) return priorReply(prior);
  const row = await db.prepare("SELECT COUNT(*) AS n FROM winners").first();
  if (row && row.n >= cfg.winners) return { result: "gone" };
  return null;
}

function findWinner(db, ipHash, device) {
  return db.prepare(FIND_WINNER_SQL).bind(device, ipHash).first();
}

// The release moment is picked once, on the first claim at or after WINDOW_START.
// INSERT OR IGNORE + SELECT makes concurrent first requests agree on one value.
// The key includes the window, so changing the window later picks a fresh moment.
async function getReleaseAt(db, cfg) {
  const select = db.prepare("SELECT value FROM meta WHERE key = ?1").bind(cfg.releaseKey);
  let row = await select.first();
  if (!row) {
    const pick = cfg.windowStart + Math.floor(random01() * (cfg.windowEnd - cfg.windowStart));
    await db
      .prepare("INSERT OR IGNORE INTO meta (key, value) VALUES (?1, ?2)")
      .bind(cfg.releaseKey, String(pick))
      .run();
    row = await select.first();
  }
  const value = Number(row && row.value);
  if (!Number.isFinite(value)) throw new Error("release moment missing or corrupt");
  return value;
}

function config(env) {
  const windowStart = Date.parse(env.WINDOW_START);
  const windowEnd = Date.parse(env.WINDOW_END);
  const closeAt = Date.parse(env.CLOSE_AT);
  const winners = Number.parseInt(env.WINNERS, 10);
  if (
    ![windowStart, windowEnd, closeAt].every(Number.isFinite) ||
    !(windowEnd > windowStart) ||
    !(closeAt >= windowEnd) ||
    !(winners >= 1 && winners <= 1000)
  ) {
    throw new Error("bad WINDOW_START / WINDOW_END / CLOSE_AT / WINNERS");
  }
  if (!env.SALT) throw new Error("SALT secret is not set");
  const releaseKey =
    "release_at " + new Date(windowStart).toISOString() + " " + new Date(windowEnd).toISOString();
  return { windowStart, windowEnd, closeAt, winners, salt: env.SALT, releaseKey };
}

async function readDevice(request) {
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > MAX_BODY) return null;
  const text = await request.text();
  if (text.length > MAX_BODY) return null;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const device = data.device;
  return typeof device === "string" && DEVICE_RE.test(device) ? device : null;
}

function makeCode() {
  return "XMAS-" + randomChars(4) + "-" + randomChars(4);
}

function randomChars(n) {
  let out = "";
  const buf = new Uint8Array(16);
  while (out.length < n) {
    crypto.getRandomValues(buf);
    for (const b of buf) {
      if (b >= 248) continue; // 248 = 31 * 8: rejection sampling, no modulo bias
      out += ALPHABET[b % 31];
      if (out.length === n) break;
    }
  }
  return out;
}

// Uniform in [0, 1) with 53 bits of randomness.
function random01() {
  const r = new Uint32Array(2);
  crypto.getRandomValues(r);
  return (r[0] * 2 ** 21 + (r[1] >>> 11)) / 2 ** 53;
}

async function sha256hex(s) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function parseTime(value) {
  if (!value) return null;
  const t = Date.parse(value);
  return Number.isFinite(t) ? t : null;
}

function changesOf(result) {
  return (result && result.meta && result.meta.changes) || 0;
}

function isConstraintError(err) {
  const text = String((err && err.message) || "") + " " + String((err && err.cause && err.cause.message) || "");
  return /constraint/i.test(text);
}

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function corsHeaders(request, env) {
  const headers = { Vary: "Origin" };
  const origin = request.headers.get("Origin");
  if (origin && allowedOrigins(env).includes(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function preflight(env, cors, methods) {
  return new Response(null, {
    status: 204,
    headers: {
      ...cors,
      "Access-Control-Allow-Methods": methods,
      "Access-Control-Allow-Headers":
        env.ALLOW_TEST === "1" ? "Content-Type, X-Test-Now, X-Test-IP" : "Content-Type",
      "Access-Control-Max-Age": "86400",
    },
  });
}

function json(body, status, extraHeaders) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}
