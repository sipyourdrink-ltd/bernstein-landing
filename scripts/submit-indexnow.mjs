/**
 * Existing IndexNow deployment notifier. Ordinary builds are always offline.
 * Run explicitly AFTER activation and public verification; see docs/indexnow.md.
 * A private deployment receipt supplies genuinely changed public URLs. Sitemap
 * lastmod differences alone are insufficient evidence (builds can touch mtimes).
 * One federated endpoint; 200 = received, 202 = key validation pending, not indexed.
 */
import fs from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://bernstein.run';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_BATCH = 1000;
const DAILY_QUOTA = 10000;
const MIN_INTERVAL_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 10000;
const RECEIPT_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const ACCEPTED = new Set(['received', 'key_validation_pending']);

function fail(code) {
  throw new Error(code); // Fixed codes only: never echo URLs, keys, or upstream bodies.
}

export function publicUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) fail('INVALID_PUBLIC_URL');
  // The existing sitemap uses the bare origin for its root. Normalize only
  // this exact spelling; every other URL still passes the strict checks below.
  if (value === ORIGIN) value = `${ORIGIN}/`;
  let u, decoded;
  try { u = new URL(value); decoded = decodeURIComponent(u.pathname); }
  catch { fail('INVALID_PUBLIC_URL'); }
  if (u.origin !== ORIGIN || u.username || u.password || u.search || u.hash
    || u.href !== value || /[\\%?#\x00-\x20]/.test(decoded)
    || decoded.split('/').length !== u.pathname.split('/').length
    || decoded.split('/').some((part) => part === '.' || part === '..' || part.startsWith('.'))
    || /^\/(?:api|_next|_private|admin|auth|account|dashboard|internal|private|login|logout|callback|preview|health|metrics)(?:\/|$)/i.test(decoded)) {
    fail('INVALID_PUBLIC_URL');
  }
  return value;
}

function lastmod(value) {
  if (value === null) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/.test(value)
    || !Number.isFinite(Date.parse(value))) fail('INVALID_LASTMOD');
  return value;
}

function entriesObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('INVALID_SNAPSHOT');
  const pairs = Object.entries(value);
  if (!pairs.length || pairs.length > 10000) fail('INVALID_SNAPSHOT');
  const normalized = pairs.map(([url, date]) => [publicUrl(url), lastmod(date)]);
  if (new Set(normalized.map(([url]) => url)).size !== normalized.length) fail('INVALID_SNAPSHOT');
  return Object.fromEntries(normalized.sort(([a], [b]) => a.localeCompare(b)));
}

/** Keep v2 and legacy URL-only snapshots; unknown lastmod never means changed. */
export function snapshotEntries(data) {
  if (data?.version === 2) return entriesObject(data.entries);
  if (Array.isArray(data?.urls) && (data.version === 1 || data.version === undefined)) {
    if (new Set(data.urls).size !== data.urls.length) fail('INVALID_SNAPSHOT');
    return entriesObject(Object.fromEntries(data.urls.map((url) => [url, null])));
  }
  fail('INVALID_SNAPSHOT');
}

export function parseSitemap(xml) {
  if (typeof xml !== 'string' || Buffer.byteLength(xml) > MAX_BYTES
    || /<!DOCTYPE|<!ENTITY/i.test(xml)
    || !/^\s*(?:<\?xml[^?]*\?>\s*)?<urlset\b[^>]*>[\s\S]*<\/urlset>\s*$/.test(xml)) fail('INVALID_SITEMAP');
  const entries = {};
  const blocks = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)];
  if (!blocks.length || blocks.length > 10000
    || (xml.match(/<url\b/g) ?? []).length !== blocks.length) fail('INVALID_SITEMAP');
  for (const [, block] of blocks) {
    const locs = [...block.matchAll(/<loc>([^<]+)<\/loc>/g)];
    const dates = [...block.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)];
    if (locs.length !== 1 || dates.length > 1) fail('INVALID_SITEMAP');
    const url = publicUrl(locs[0][1].trim().replaceAll('&amp;', '&'));
    if (Object.hasOwn(entries, url)) fail('DUPLICATE_SITEMAP_URL');
    entries[url] = lastmod(dates.length ? dates[0][1].trim() : null);
  }
  return entriesObject(entries);
}

export function validateReceipt(receipt, revision, now) {
  const at = Date.parse(receipt?.verifiedAt);
  if (!/^[a-f0-9]{40}$/.test(revision ?? '') || receipt?.version !== 1
    || receipt.revision !== revision || receipt.origin !== ORIGIN
    || !Number.isFinite(at) || at > now + 60000 || now - at > RECEIPT_MAX_AGE_MS
    || !Array.isArray(receipt.changes) || receipt.changes.length > MAX_BATCH) fail('INVALID_DEPLOYMENT_RECEIPT');
  const changes = receipt.changes.map((item) => {
    if (!['added', 'updated', 'removed'].includes(item?.kind)) fail('INVALID_DEPLOYMENT_RECEIPT');
    return { url: publicUrl(item.url), kind: item.kind };
  }).sort((a, b) => a.url.localeCompare(b.url));
  if (new Set(changes.map((item) => item.url)).size !== changes.length) fail('DUPLICATE_DEPLOYMENT_URL');
  return changes;
}

/** Explicit deployment evidence bounds the delta; never submit the whole sitemap. */
export function verifiedDelta(previous, live, changes) {
  for (const { url, kind } of changes) {
    const before = Object.hasOwn(previous, url), after = Object.hasOwn(live, url);
    if ((kind === 'added' && (before || !after))
      || (kind === 'updated' && (!before || !after))
      || (kind === 'removed' && (!before || after))) fail('DEPLOYMENT_SITEMAP_MISMATCH');
  }
  return changes.map(({ url }) => url);
}

function inside(parent, candidate) {
  const relative = path.relative(parent, candidate);
  return !relative || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

async function privateStateDirectory(directory, publicDir) {
  if (typeof directory !== 'string' || !path.isAbsolute(directory)
    || inside(ROOT, path.resolve(directory)) || inside(path.resolve(publicDir), path.resolve(directory))) fail('PRIVATE_STATE_REQUIRED');
  await fs.mkdir(directory, { recursive: true, mode: 0o700 });
  const real = await fs.realpath(directory);
  const realPublic = await fs.realpath(publicDir);
  if (inside(await fs.realpath(ROOT), real) || inside(realPublic, real)) fail('PRIVATE_STATE_REQUIRED');
  await fs.chmod(real, 0o700);
  return real;
}

async function readBoundedFile(file, maximum, code) {
  // Inspect and read the same descriptor. O_NOFOLLOW rejects a symlink at open,
  // avoiding a check/read race; reads stay bounded even if the inode grows.
  const handle = await fs.open(file, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > maximum) fail(code);
    const buffer = Buffer.alloc(maximum + 1);
    let length = 0;
    while (length <= maximum) {
      const { bytesRead } = await handle.read(buffer, length, maximum + 1 - length, length);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > maximum) fail(code);
    return buffer.subarray(0, length).toString('utf8');
  } finally { await handle.close(); }
}

async function readJson(file, optional = false) {
  try {
    const text = await readBoundedFile(file, MAX_BYTES, 'INVALID_JSON_FILE');
    try { return JSON.parse(text); } catch { fail('INVALID_JSON_FILE'); }
  } catch (error) {
    if (optional && error.code === 'ENOENT') return null;
    if (/^[A-Z_]+$/.test(error.message)) throw error;
    fail('PRIVATE_FILE_READ_FAILED');
  }
}

async function writeState(file, state) {
  const temporary = `${file}.${randomUUID()}.tmp`;
  const handle = await fs.open(temporary, 'wx', 0o600);
  try {
    await handle.writeFile(`${JSON.stringify(state, null, 2)}\n`, 'utf8');
    await handle.sync();
  } finally { await handle.close(); }
  await fs.rename(temporary, file);
  const directory = await fs.open(path.dirname(file), 'r');
  try { await directory.sync(); } finally { await directory.close(); }
}

function validateState(state) {
  if (state?.version !== 3 || state.origin !== ORIGIN || !Array.isArray(state.receipts)) fail('INVALID_PRIVATE_STATE');
  state.entries = entriesObject(state.entries);
  const ids = new Set();
  for (const r of state.receipts) {
    if (!/^[a-f0-9]{64}$/.test(r.id ?? '') || ids.has(r.id)
      || !/^[a-f0-9]{40}$/.test(r.revision ?? '') || !Number.isFinite(Date.parse(r.at))
      || !Number.isSafeInteger(r.count) || r.count < 0 || r.count > MAX_BATCH
      || !['in_flight', 'uncertain', 'rejected', 'baseline_only', 'no_changes', ...ACCEPTED].includes(r.status)) fail('INVALID_PRIVATE_STATE');
    ids.add(r.id);
  }
  return state;
}

async function boundedText(response, maximum) {
  if (Number(response.headers.get('content-length') ?? 0) > maximum) fail('RESPONSE_TOO_LARGE');
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maximum) fail('RESPONSE_TOO_LARGE');
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); }
  return Buffer.concat(chunks).toString('utf8');
}

async function getPublic(url, maximum, fetchImpl, timeoutMs) {
  const response = await fetchImpl(url, {
    redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(timeoutMs),
    headers: { 'User-Agent': 'bernstein-landing-indexnow/2.0' },
  });
  if (response.status !== 200 || response.redirected) fail('PUBLIC_VERIFICATION_FAILED');
  return boundedText(response, maximum);
}

async function pickKey(publicDir) {
  const names = (await fs.readdir(publicDir)).filter((name) => /^[a-f0-9]{32}\.txt$/.test(name)).sort();
  if (!names.length) fail('OWNERSHIP_PROOF_MISSING');
  const name = names[0];
  const proof = path.join(publicDir, name);
  const key = name.slice(0, -4);
  if ((await readBoundedFile(proof, 256, 'OWNERSHIP_PROOF_INVALID')).trim() !== key) fail('OWNERSHIP_PROOF_INVALID');
  return { key, keyLocation: `${ORIGIN}/${name}` };
}

async function publiclyVerifiedUrls(previous, live, changes, fetchImpl, timeoutMs) {
  verifiedDelta(previous, live, changes);
  // The private manifest authorizes selection; submitted strings come from
  // public responses, never from a private file. This also proves removals.
  const urls = Object.keys(live).filter((url) => changes.some((change) => change.kind !== 'removed' && change.url === url));
  for (const change of changes.filter((item) => item.kind === 'removed')) {
    const response = await fetchImpl(change.url, {
      method: 'HEAD', redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(timeoutMs),
      headers: { 'User-Agent': 'bernstein-landing-indexnow/2.0' },
    });
    await response.body?.cancel().catch(() => {});
    if (![301, 308, 404, 410].includes(response.status) || response.redirected
      || response.url !== change.url) fail('REMOVAL_NOT_PUBLICLY_VERIFIED');
    if ([301, 308].includes(response.status)) {
      const target = publicUrl(new URL(response.headers.get('location') ?? '', response.url).href);
      if (!Object.hasOwn(live, target)) fail('REMOVAL_REDIRECT_NOT_PUBLIC');
    }
    urls.push(publicUrl(response.url));
  }
  return urls.sort();
}

/** Dependency injection is for offline behavior tests, never an alternate endpoint. */
export async function runIndexNow(options = {}, dependencies = {}) {
  if (options.postDeploy !== true) return { status: 'skipped_build', submitted: 0 };
  const fetchImpl = dependencies.fetchImpl ?? globalThis.fetch;
  const now = (dependencies.now ?? Date.now)();
  const timeoutMs = dependencies.timeoutMs ?? TIMEOUT_MS;
  const publicDir = path.resolve(options.publicDir ?? path.join(ROOT, 'public'));
  const receipt = await readJson(options.receiptFile);
  const changes = validateReceipt(receipt, options.revision, now);
  const id = createHash('sha256').update(JSON.stringify([ORIGIN, options.revision, changes])).digest('hex');
  const directory = await privateStateDirectory(options.stateDir, publicDir);
  const stateFile = path.join(directory, 'state.json');
  const lockFile = path.join(directory, 'submit.lock');
  let lock;
  try { lock = await fs.open(lockFile, 'wx', 0o600); }
  catch { fail('STATE_LOCKED_REVIEW_REQUIRED'); }
  try {
    let state = await readJson(stateFile, true);
    if (state) {
      state = validateState(state);
      const recorded = state.receipts.find((r) => r.id === id);
      if (recorded) return { status: `already_${recorded.status}`, submitted: 0, httpStatus: recorded.httpStatus ?? null };
      if (state.receipts.some((r) => ['in_flight', 'uncertain'].includes(r.status))) fail('UNCERTAIN_ATTEMPT_REVIEW_REQUIRED');
    }
    const live = parseSitemap(await getPublic(`${ORIGIN}/sitemap.xml`, MAX_BYTES, fetchImpl, timeoutMs));
    let baselineOnly = false;
    if (!state) {
      const legacy = options.legacySnapshot ? await readJson(options.legacySnapshot, true) : null;
      baselineOnly = legacy === null;
      state = { version: 3, origin: ORIGIN, entries: legacy ? snapshotEntries(legacy) : live, receipts: [] };
      // Persist the imported baseline before any network submission. It is never
      // a successful notification, and missing history must not trigger site-wide POST.
      await writeState(stateFile, state);
    }
    const at = new Date(now).toISOString();
    if (baselineOnly || changes.length === 0) {
      const status = baselineOnly ? 'baseline_only' : 'no_changes';
      // With no notification, preserve an existing baseline. A missing baseline
      // was explicitly established above and is labeled baseline_only.
      state.receipts.push({ id, revision: options.revision, at, count: 0, status });
      await writeState(stateFile, state);
      return { status, submitted: 0 };
    }
    const urls = await publiclyVerifiedUrls(state.entries, live, changes, fetchImpl, timeoutMs);
    const day = at.slice(0, 10);
    const attemptedToday = state.receipts.filter((r) => r.at.slice(0, 10) === day).reduce((total, r) => total + r.count, 0);
    if (attemptedToday + urls.length > DAILY_QUOTA) fail('DAILY_QUOTA_REACHED');
    const lastAttempt = Math.max(0, ...state.receipts.filter((r) => r.count > 0).map((r) => Date.parse(r.at)));
    if (lastAttempt && now - lastAttempt < MIN_INTERVAL_MS) fail('RATE_LIMITED');
    const proof = await pickKey(publicDir);
    const key = (await getPublic(proof.keyLocation, 256, fetchImpl, timeoutMs)).trim();
    if (key !== proof.key) fail('LIVE_OWNERSHIP_PROOF_MISMATCH');
    const keyLocation = `${ORIGIN}/${key}.txt`;
    const attempt = { id, revision: options.revision, at, count: urls.length, status: 'in_flight' };
    state.receipts.push(attempt);
    await writeState(stateFile, state); // Crash/timeout after this point cannot silently replay.
    let response;
    try {
      response = await fetchImpl(ENDPOINT, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(timeoutMs),
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host: new URL(ORIGIN).host, key, keyLocation, urlList: urls }),
      });
      // Status is the protocol receipt. Provider bodies may echo keys: never read/log them.
      await response.body?.cancel().catch(() => {});
    } catch {
      attempt.status = 'uncertain';
      await writeState(stateFile, state);
      return { status: 'uncertain', submitted: 0, attempted: urls.length };
    }
    attempt.httpStatus = response.status;
    if (!response.redirected && (response.status === 200 || response.status === 202)) {
      attempt.status = response.status === 200 ? 'received' : 'key_validation_pending';
      state.entries = live;
    } else {
      // A 5xx may follow a processed request. Treat it as ambiguous, not retryable.
      attempt.status = response.status >= 500 || response.redirected ? 'uncertain' : 'rejected';
    }
    await writeState(stateFile, state);
    return { status: attempt.status, submitted: ACCEPTED.has(attempt.status) ? urls.length : 0, attempted: urls.length, httpStatus: response.status };
  } finally {
    await lock.close();
    await fs.unlink(lockFile);
  }
}

function cliOptions(argv) {
  if (!argv.includes('--post-deploy')) return {};
  const allowed = new Map([
    ['--revision', 'revision'], ['--receipt', 'receiptFile'], ['--state-dir', 'stateDir'],
    ['--legacy-snapshot', 'legacySnapshot'], ['--public-dir', 'publicDir'],
  ]);
  const options = { postDeploy: true };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--post-deploy') continue;
    const key = allowed.get(argv[i]);
    if (!key || typeof argv[i + 1] !== 'string' || argv[i + 1].startsWith('--') || Object.hasOwn(options, key)) fail('INVALID_ARGUMENTS');
    options[key] = argv[++i];
  }
  if (!options.revision || !options.receiptFile || !options.stateDir) fail('DEPLOYMENT_ARGUMENTS_REQUIRED');
  return options;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  Promise.resolve().then(() => runIndexNow(cliOptions(process.argv.slice(2)))).then((result) => {
    console.log(`[indexnow] ${JSON.stringify(result)}`);
    if (result.status.includes('uncertain') || result.status.includes('rejected')) process.exitCode = 1;
  }).catch((error) => {
    console.warn(`[indexnow] ${/^[A-Z_]+$/.test(error.message) ? error.message : 'COLLECTION_FAILED'}`);
    process.exitCode = 1;
  });
}
