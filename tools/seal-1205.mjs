#!/usr/bin/env node
// Seals the 12.05 page (人月圆时): the story and its photos are stored only as AES-256-GCM ciphertext
// in 1205/sealed.json. The key stays private until the unseal workflow (.github/workflows/unseal-1205.yml)
// publishes 1205/key.json on 2026-12-05 00:00 Beijing time. Before that, the page source shows nothing.
//
// Private files live in <main checkout>/.private/1205/ (gitignored, never commit them):
//   story.txt              the story in the page's markup (see the parser in 1205/index.html)
//   night.jpg, temple.jpg  the two photos from that night
//   key.txt                the key (base64url) — the same value goes in the UNSEAL_KEY_1205 repo secret
//
//   node tools/seal-1205.mjs seal        story + photos → 1205/sealed.json (makes key.txt if missing)
//   node tools/seal-1205.mjs open        1205/sealed.json → story.txt + photos, to edit and re-seal
//   node tools/seal-1205.mjs preview     write 1205/key.json for a local preview (gitignored)
//   node tools/seal-1205.mjs unpreview   remove it again
//   node tools/seal-1205.mjs link        print the owner's preview link (…/1205/#k=…); keep it private
//   KEY=… node tools/seal-1205.mjs verify   check a key opens 1205/sealed.json (the workflow runs this)
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sealedPath = join(repo, '1205', 'sealed.json');
const keyJsonPath = join(repo, '1205', 'key.json');
const PHOTOS = ['night', 'temple'];

function privateDir() {
  if (process.env.SEAL_PRIVATE_DIR) return process.env.SEAL_PRIVATE_DIR;
  const common = execSync('git rev-parse --path-format=absolute --git-common-dir', { cwd: repo }).toString().trim();
  return join(dirname(common), '.private', '1205');
}
const b64u = (b) => Buffer.from(b).toString('base64url');
const unb64u = (s) => Buffer.from(s.trim(), 'base64url');

function readKey(create) {
  const p = join(privateDir(), 'key.txt');
  if (existsSync(p)) return unb64u(readFileSync(p, 'utf8'));
  if (!create) throw new Error(`no key at ${p}`);
  mkdirSync(dirname(p), { recursive: true });
  const k = randomBytes(32);
  writeFileSync(p, b64u(k) + '\n');
  console.log(`new key written to ${p} — set it as the UNSEAL_KEY_1205 secret:`);
  console.log(`  gh secret set UNSEAL_KEY_1205 < "${p}"`);
  return k;
}

function open(key) {
  const s = JSON.parse(readFileSync(sealedPath, 'utf8'));
  const raw = unb64u(s.ct);
  const d = createDecipheriv('aes-256-gcm', key, unb64u(s.iv));
  d.setAuthTag(raw.subarray(raw.length - 16));
  return Buffer.concat([d.update(raw.subarray(0, raw.length - 16)), d.final()]).toString('utf8');
}

const cmd = process.argv[2];
if (cmd === 'seal') {
  const key = readKey(true), dir = privateDir();
  const payload = { v: 2, story: readFileSync(join(dir, 'story.txt'), 'utf8'), photos: {} };
  for (const n of PHOTOS) payload.photos[n] = 'data:image/jpeg;base64,' + readFileSync(join(dir, n + '.jpg')).toString('base64');
  const plain = Buffer.from(JSON.stringify(payload));
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(plain), c.final(), c.getAuthTag()]);
  writeFileSync(sealedPath, JSON.stringify({ v: 2, alg: 'AES-256-GCM', iv: b64u(iv), ct: b64u(ct) }) + '\n');
  if (open(key) !== plain.toString('utf8')) throw new Error('round-trip check failed');
  console.log(`sealed story (${Buffer.byteLength(payload.story)} bytes) + ${PHOTOS.length} photos → ${sealedPath} (${Math.round(plain.length / 1024)} KB)`);
} else if (cmd === 'open') {
  const dir = privateDir(), p = JSON.parse(open(readKey(false)));
  writeFileSync(join(dir, 'story.txt'), p.story);
  for (const n of PHOTOS) writeFileSync(join(dir, n + '.jpg'), Buffer.from(p.photos[n].split(',')[1], 'base64'));
  console.log(`opened → ${dir}`);
} else if (cmd === 'preview') {
  writeFileSync(keyJsonPath, JSON.stringify({ k: b64u(readKey(false)) }) + '\n');
  console.log(`wrote ${keyJsonPath} (gitignored) — run "unpreview" when done`);
} else if (cmd === 'unpreview') {
  rmSync(keyJsonPath, { force: true });
  console.log('removed 1205/key.json');
} else if (cmd === 'link') {
  console.log(`https://nazajtang.work/1205/#k=${b64u(readKey(false))}`);
} else if (cmd === 'verify') {
  if (!process.env.KEY) throw new Error('KEY is empty');
  const p = JSON.parse(open(unb64u(process.env.KEY)));
  if (!p.story || !p.photos) throw new Error('payload is incomplete');
  console.log('key opens 1205/sealed.json');
} else {
  console.log('usage: node tools/seal-1205.mjs seal|open|preview|unpreview|link|verify');
  process.exit(1);
}
