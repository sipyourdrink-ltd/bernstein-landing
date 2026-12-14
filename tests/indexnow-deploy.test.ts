/** Deployment notifier behavior; all HTTP is synthetic, no search-engine POST. */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { runIndexNow, parseSitemap, publicUrl, snapshotEntries } from '../scripts/submit-indexnow.mjs';

const ORIGIN = 'https://bernstein.run';
const REVISION = 'a'.repeat(40);
const NOW = Date.parse('2026-12-14T12:00:00.000Z');
const KEY = 'f'.repeat(32); // Synthetic fixture, never a production proof.
const dirs: string[] = [];
after(async () => { for (const dir of dirs) await fs.rm(dir, { recursive: true, force: true }); });

type Change = { url: string; kind: 'added' | 'updated' | 'removed' };
type Entries = Record<string, string | null>;
const previous: Entries = { [`${ORIGIN}/`]: '2026-12-11', [`${ORIGIN}/cli-quickstart`]: '2026-12-11' };
const live: Entries = { [`${ORIGIN}/`]: '2026-12-14', [`${ORIGIN}/cli-quickstart`]: '2026-12-14' };
function xml(entries: Entries) {
  return `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.entries(entries).map(([url, date]) => `<url><loc>${url}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`).join('')}</urlset>`;
}

async function fixture(settings: {
  legacy?: boolean; changes?: Change[]; live?: Entries; status?: number;
  throwPost?: boolean; sitemap?: string; proofBody?: string;
} = {}) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'indexnow-deploy-'));
  dirs.push(directory);
  const publicDir = path.join(directory, 'public');
  const stateDir = path.join(directory, 'private-state');
  const receiptFile = path.join(directory, 'deployment.json');
  const legacySnapshot = path.join(directory, 'legacy.json');
  await fs.mkdir(publicDir);
  await fs.writeFile(path.join(publicDir, `${KEY}.txt`), KEY);
  const receipt = { version: 1, revision: REVISION, origin: ORIGIN, verifiedAt: new Date(NOW).toISOString(), changes: settings.changes ?? [{ url: `${ORIGIN}/cli-quickstart`, kind: 'updated' }] };
  await fs.writeFile(receiptFile, JSON.stringify(receipt));
  if (settings.legacy !== false) await fs.writeFile(legacySnapshot, JSON.stringify({ version: 2, entries: previous }));
  const calls: { url: string; method: string; body: string | null }[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    calls.push({ url, method: init?.method ?? 'GET', body: typeof init?.body === 'string' ? init.body : null });
    assert.equal(init?.redirect, init?.method === 'HEAD' ? 'manual' : 'error');
    assert.ok(init?.signal, 'all HTTP requests have a deadline');
    if (init?.method === 'POST') {
      if (settings.throwPost) throw new Error('private-upstream-detail-must-not-escape');
      return new Response('provider-body-must-not-be-read', { status: settings.status ?? 200 });
    }
    if (init?.method === 'HEAD') {
      const response = new Response(null, { status: 404 });
      Object.defineProperty(response, 'url', { value: url });
      return response;
    }
    if (url.endsWith('/sitemap.xml')) return new Response(settings.sitemap ?? xml(settings.live ?? live));
    if (url.endsWith(`/${KEY}.txt`)) return new Response(settings.proofBody ?? KEY);
    assert.fail('unexpected network request');
  };
  const options = { postDeploy: true, revision: REVISION, receiptFile, stateDir, publicDir, legacySnapshot };
  const dependencies = { fetchImpl, now: () => NOW };
  const state = async () => JSON.parse(await fs.readFile(path.join(stateDir, 'state.json'), 'utf8'));
  return { directory, options, dependencies, calls, receipt, state,
    posts: () => calls.filter((c) => c.method === 'POST'),
    setReceipt: async (next: unknown) => fs.writeFile(receiptFile, JSON.stringify(next)),
    writeState: async (next: unknown) => {
      await fs.mkdir(stateDir, { recursive: true });
      await fs.writeFile(path.join(stateDir, 'state.json'), JSON.stringify(next));
    },
  };
}

test('ordinary postbuild is offline even outside CI and with deployment env present', async () => {
  const f = await fixture();
  assert.deepEqual(await runIndexNow({}, f.dependencies), { status: 'skipped_build', submitted: 0 });
  assert.equal(f.calls.length, 0);
  const process = spawnSync(globalThis.process.execPath, [path.resolve(import.meta.dirname, '../scripts/submit-indexnow.mjs')], {
    encoding: 'utf8', env: { ...globalThis.process.env, GITHUB_ACTIONS: '', SITE_URL: 'https://must-not-be-fetched.invalid' },
  });
  assert.equal(process.status, 0);
  assert.match(process.stdout, /skipped_build/);
});

test('only explicitly verified changed URL is sent once to the federated endpoint despite every lastmod changing', async () => {
  const f = await fixture();
  const result = await runIndexNow(f.options, f.dependencies);
  assert.deepEqual(result, { status: 'received', submitted: 1, attempted: 1, httpStatus: 200 });
  assert.equal(f.posts().length, 1);
  assert.equal(f.posts()[0].url, 'https://api.indexnow.org/indexnow');
  const body = JSON.parse(f.posts()[0].body!);
  assert.deepEqual(body.urlList, [`${ORIGIN}/cli-quickstart`]);
  assert.equal(body.host, 'bernstein.run');
  assert.equal(body.key, KEY);
  assert.deepEqual((await f.state()).entries, live);
  const stored = await fs.readFile(path.join(f.options.stateDir, 'state.json'), 'utf8');
  assert.ok(!stored.includes(KEY));
  assert.ok(!stored.includes('provider-body'));
  assert.equal((await fs.stat(f.options.stateDir)).mode & 0o777, 0o700);
  assert.equal((await fs.stat(path.join(f.options.stateDir, 'state.json'))).mode & 0o777, 0o600);
});

test('repeating the same verified revision/delta performs no further network request', async () => {
  const f = await fixture();
  await runIndexNow(f.options, f.dependencies);
  const count = f.calls.length;
  const again = await runIndexNow(f.options, f.dependencies);
  assert.equal(again.status, 'already_received');
  assert.equal(again.submitted, 0);
  assert.equal(f.calls.length, count);
  assert.equal((await f.state()).receipts.length, 1);
});

test('202 is a distinct key-validation-pending receipt and is not resubmitted', async () => {
  const f = await fixture({ status: 202 });
  assert.equal((await runIndexNow(f.options, f.dependencies)).status, 'key_validation_pending');
  assert.equal((await runIndexNow(f.options, f.dependencies)).status, 'already_key_validation_pending');
  assert.equal(f.posts().length, 1);
});

test('new URLs and deleted URLs are both notified when explicitly verified', async () => {
  const f = await fixture({ live: { [`${ORIGIN}/`]: '2026-12-14', [`${ORIGIN}/new-guide`]: '2026-12-14' }, changes: [
    { url: `${ORIGIN}/new-guide`, kind: 'added' }, { url: `${ORIGIN}/cli-quickstart`, kind: 'removed' },
  ] });
  assert.equal((await runIndexNow(f.options, f.dependencies)).submitted, 2);
  assert.deepEqual(JSON.parse(f.posts()[0].body!).urlList, [`${ORIGIN}/cli-quickstart`, `${ORIGIN}/new-guide`]);
});

test('legacy v2 migration does not resubmit its existing URL population', async () => {
  const f = await fixture({ changes: [], live: previous });
  assert.equal((await runIndexNow(f.options, f.dependencies)).status, 'no_changes');
  assert.equal(f.posts().length, 0);
  assert.deepEqual((await f.state()).entries, previous);
  assert.deepEqual(snapshotEntries({ urls: Object.keys(previous) }), Object.fromEntries(Object.keys(previous).map((url) => [url, null])));
});

test('missing baseline establishes history without a whole-site submission', async () => {
  const f = await fixture({ legacy: false });
  assert.equal((await runIndexNow(f.options, f.dependencies)).status, 'baseline_only');
  assert.equal(f.posts().length, 0);
  assert.deepEqual((await f.state()).entries, live);
  assert.equal((await runIndexNow(f.options, f.dependencies)).status, 'already_baseline_only');
});

test('403/422/429 and unexpected 2xx preserve previous snapshot and do not automatically replay', async () => {
  for (const status of [201, 204, 403, 422, 429]) {
    const f = await fixture({ status });
    // 204 cannot carry a Response body; stub only this response shape.
    if (status === 204) f.dependencies.fetchImpl = async (input, init) => init?.method === 'POST'
      ? new Response(null, { status: 204 })
      : new Response(String(input).endsWith('/sitemap.xml') ? xml(live) : KEY);
    const result = await runIndexNow(f.options, f.dependencies);
    assert.equal(result.status, 'rejected');
    assert.equal(result.submitted, 0);
    assert.deepEqual((await f.state()).entries, previous);
    const second = await runIndexNow(f.options, f.dependencies);
    assert.equal(second.status, 'already_rejected');
    assert.equal((await f.state()).receipts.length, 1);
  }
});

test('network error and 5xx persist uncertainty and block duplicate attempts', async () => {
  for (const settings of [{ throwPost: true }, { status: 503 }]) {
    const f = await fixture(settings);
    const result = await runIndexNow(f.options, f.dependencies);
    assert.equal(result.status, 'uncertain');
    assert.equal(result.submitted, 0);
    assert.deepEqual((await f.state()).entries, previous);
    assert.equal((await runIndexNow(f.options, f.dependencies)).status, 'already_uncertain');
    const next = { ...f.receipt, revision: 'b'.repeat(40) };
    await f.setReceipt(next);
    await assert.rejects(runIndexNow({ ...f.options, revision: next.revision }, f.dependencies), /UNCERTAIN_ATTEMPT_REVIEW_REQUIRED/);
    assert.equal(f.posts().length, 1);
  }
});

test('crash marker prevents replay even when provider outcome was never recorded', async () => {
  const f = await fixture();
  await f.writeState({ version: 3, origin: ORIGIN, entries: previous, receipts: [
    { id: 'b'.repeat(64), revision: 'b'.repeat(40), at: new Date(NOW - 7200000).toISOString(), count: 1, status: 'in_flight' },
  ] });
  await assert.rejects(runIndexNow(f.options, f.dependencies), /UNCERTAIN_ATTEMPT_REVIEW_REQUIRED/);
  assert.equal(f.calls.length, 0);
});

test('daily quota is durable, includes failed attempts, and never silently truncates URLs', async () => {
  const f = await fixture();
  await f.writeState({ version: 3, origin: ORIGIN, entries: previous, receipts: Array.from({ length: 10 }, (_, i) => ({
    id: i.toString(16).padStart(64, '0'), revision: 'b'.repeat(40), at: '2026-12-14T00:00:00.000Z', count: 1000, status: i === 0 ? 'rejected' : 'received',
  })) });
  await assert.rejects(runIndexNow(f.options, f.dependencies), /DAILY_QUOTA_REACHED/);
  assert.equal(f.posts().length, 0);
  assert.deepEqual((await f.state()).entries, previous);
  assert.equal((await f.state()).receipts.length, 10);
});

test('different deployment cannot bypass the durable one-hour spacing', async () => {
  const f = await fixture();
  await runIndexNow(f.options, f.dependencies);
  const receipt = { ...f.receipt, revision: 'b'.repeat(40) };
  await f.setReceipt(receipt);
  await assert.rejects(runIndexNow({ ...f.options, revision: receipt.revision }, f.dependencies), /RATE_LIMITED/);
  assert.equal(f.posts().length, 1);
});

test('receipt must match revision, origin, freshness, and contain unique public URLs', async () => {
  for (const override of [
    { revision: 'b'.repeat(40) }, { origin: 'https://other.example' }, { verifiedAt: '2026-12-11T00:00:00Z' },
    { verifiedAt: '2026-12-15T00:00:00Z' }, { changes: [{ url: `${ORIGIN}/api/private`, kind: 'updated' }] },
    { changes: [{ url: `${ORIGIN}/`, kind: 'updated' }, { url: `${ORIGIN}/`, kind: 'updated' }] },
  ]) {
    const f = await fixture();
    await f.setReceipt({ ...f.receipt, ...override });
    await assert.rejects(runIndexNow(f.options, f.dependencies));
    assert.equal(f.calls.length, 0);
  }
});

test('off-origin, credentialed, query, private, and encoded traversal URLs are rejected', () => {
  for (const url of ['http://bernstein.run/', 'https://other.example/', 'https://a:b@bernstein.run/', `${ORIGIN}/?token=private`, `${ORIGIN}/#draft`, `${ORIGIN}/admin`, `${ORIGIN}/api/health`, `${ORIGIN}/.env`, `${ORIGIN}/docs/%2e%2e/private`, `${ORIGIN}/%61pi/private`, `${ORIGIN}/docs%2Fprivate`, `${ORIGIN}/%252eenv`]) {
    assert.throws(() => publicUrl(url), /INVALID_PUBLIC_URL/);
  }
  assert.equal(publicUrl(`${ORIGIN}/cli-quickstart`), `${ORIGIN}/cli-quickstart`);
});

test('only the exact bare canonical origin is normalized; other path and origin guards stay strict', () => {
  assert.equal(publicUrl(ORIGIN), `${ORIGIN}/`);
  assert.equal(publicUrl(`${ORIGIN}/`), `${ORIGIN}/`);
  for (const suffix of ['/Guide', '/Guide/', '/guide']) {
    assert.equal(publicUrl(`${ORIGIN}${suffix}`), `${ORIGIN}${suffix}`);
  }
  for (const url of ['https://BERNSTEIN.run', 'https://bernstein.run:443', `${ORIGIN}?`, `${ORIGIN}#`]) {
    assert.throws(() => publicUrl(url), /INVALID_PUBLIC_URL/);
  }
});

test('real bare-root sitemap works with either legacy root form and only notifies the explicit page once', async () => {
  const bareLive = { [ORIGIN]: live[`${ORIGIN}/`], [`${ORIGIN}/cli-quickstart`]: live[`${ORIGIN}/cli-quickstart`] };
  for (const root of [ORIGIN, `${ORIGIN}/`]) {
    const f = await fixture({ sitemap: xml(bareLive) });
    await fs.writeFile(f.options.legacySnapshot, JSON.stringify({ version: 2, entries: {
      [root]: previous[`${ORIGIN}/`], [`${ORIGIN}/cli-quickstart`]: previous[`${ORIGIN}/cli-quickstart`],
    } }));
    assert.equal((await runIndexNow(f.options, f.dependencies)).status, 'received');
    assert.deepEqual((await f.state()).entries, live);
    assert.deepEqual(JSON.parse(f.posts()[0].body!).urlList, [`${ORIGIN}/cli-quickstart`]);
    const calls = f.calls.length;
    assert.equal((await runIndexNow(f.options, f.dependencies)).status, 'already_received');
    assert.equal(f.calls.length, calls);
    assert.equal(f.posts().length, 1);
  }
  assert.deepEqual(snapshotEntries({ urls: [ORIGIN, `${ORIGIN}/cli-quickstart`] }), {
    [`${ORIGIN}/`]: null, [`${ORIGIN}/cli-quickstart`]: null,
  });
});

test('duplicate canonical root aliases fail instead of silently collapsing sitemap or stored history', async () => {
  for (const date of ['2026-12-11', '2026-12-12']) {
    const entries = { [ORIGIN]: '2026-12-11', [`${ORIGIN}/`]: date };
    assert.throws(() => parseSitemap(xml(entries)), /DUPLICATE_SITEMAP_URL/);
    assert.throws(() => snapshotEntries({ version: 2, entries }), /INVALID_SNAPSHOT/);
    const f = await fixture();
    await f.writeState({ version: 3, origin: ORIGIN, entries, receipts: [] });
    await assert.rejects(runIndexNow(f.options, f.dependencies), /INVALID_SNAPSHOT/);
    assert.equal(f.calls.length, 0);
  }
  assert.throws(() => snapshotEntries({ urls: [ORIGIN, `${ORIGIN}/`] }), /INVALID_SNAPSHOT/);
});

test('receipt cannot authorize the canonical root twice through slash aliases', async () => {
  const f = await fixture({ changes: [
    { url: ORIGIN, kind: 'updated' }, { url: `${ORIGIN}/`, kind: 'updated' },
  ] });
  await assert.rejects(runIndexNow(f.options, f.dependencies), /DUPLICATE_DEPLOYMENT_URL/);
  assert.equal(f.calls.length, 0);
});

test('empty, partial, malformed, duplicate, and unsafe sitemaps cannot advance state', async () => {
  for (const sitemap of ['', '<urlset></urlset>', '<html>try again</html>', xml(previous).replace('</urlset>', ''),
    '<!DOCTYPE x><urlset><url><loc>https://bernstein.run/</loc></url></urlset>',
    '<urlset><url><loc>https://bernstein.run/</loc></url><url><loc>https://bernstein.run/</loc></url></urlset>',
    xml({ [`${ORIGIN}/private/report`]: null })]) {
    const f = await fixture({ sitemap });
    await assert.rejects(runIndexNow(f.options, f.dependencies));
    assert.equal(f.posts().length, 0);
    await assert.rejects(fs.access(path.join(f.options.stateDir, 'state.json')));
  }
  assert.deepEqual(parseSitemap(xml(previous)), previous);
});

test('malformed private/legacy state is an error, never treated as missing history', async () => {
  for (const privateState of [false, true]) {
    const f = await fixture();
    const target = privateState ? path.join(f.options.stateDir, 'state.json') : f.options.legacySnapshot;
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, '{invalid');
    await assert.rejects(runIndexNow(f.options, f.dependencies), /INVALID_JSON_FILE/);
    assert.equal(f.posts().length, 0);
  }
});

test('state inside public directory is rejected and competing notifier cannot acquire lock', async () => {
  const f = await fixture();
  await assert.rejects(runIndexNow({ ...f.options, stateDir: path.join(f.options.publicDir, 'state') }, f.dependencies), /PRIVATE_STATE_REQUIRED/);
  await fs.mkdir(f.options.stateDir);
  await fs.writeFile(path.join(f.options.stateDir, 'submit.lock'), '');
  await assert.rejects(runIndexNow(f.options, f.dependencies), /STATE_LOCKED_REVIEW_REQUIRED/);
  assert.equal(f.calls.length, 0);
});

test('mismatching deployment/sitemap evidence and wrong live ownership proof stop before POST', async () => {
  const f = await fixture({ changes: [{ url: `${ORIGIN}/cli-quickstart`, kind: 'removed' }] });
  await assert.rejects(runIndexNow(f.options, f.dependencies), /DEPLOYMENT_SITEMAP_MISMATCH/);
  assert.equal(f.posts().length, 0);
  const badProof = await fixture({ proofBody: 'wrong-proof' });
  await assert.rejects(runIndexNow(badProof.options, badProof.dependencies), /LIVE_OWNERSHIP_PROOF_MISMATCH/);
  assert.equal(badProof.posts().length, 0);
});

test('removal must be a public 404/410 or equivalent same-origin redirect, never a hidden or still-live page', async () => {
  for (const status of [200, 401, 403, 500]) {
    const f = await fixture({ live: { [`${ORIGIN}/`]: '2026-12-14' }, changes: [{ url: `${ORIGIN}/cli-quickstart`, kind: 'removed' }] });
    const original = f.dependencies.fetchImpl;
    f.dependencies.fetchImpl = async (input, init) => {
      if (init?.method !== 'HEAD') return original(input, init);
      const response = new Response(null, { status });
      Object.defineProperty(response, 'url', { value: String(input) });
      return response;
    };
    await assert.rejects(runIndexNow(f.options, f.dependencies), /REMOVAL_NOT_PUBLICLY_VERIFIED/);
    assert.equal(f.posts().length, 0);
  }
});

test('symlinked private state or ownership proof fails closed without reading its target', async () => {
  for (const target of ['state', 'proof']) {
    const f = await fixture();
    if (target === 'state') {
      await fs.mkdir(f.options.stateDir);
      await fs.symlink(f.options.legacySnapshot, path.join(f.options.stateDir, 'state.json'));
    } else {
      const proof = path.join(f.options.publicDir, `${KEY}.txt`);
      const replacement = path.join(f.directory, 'proof-copy');
      await fs.rename(proof, replacement);
      await fs.symlink(replacement, proof);
    }
    await assert.rejects(runIndexNow(f.options, f.dependencies));
    assert.equal(f.posts().length, 0);
  }
});

test('sitemap body and HTTP timeout are bounded; no provider submission after either failure', async () => {
  const huge = await fixture({ sitemap: 'x'.repeat(2 * 1024 * 1024 + 1) });
  await assert.rejects(runIndexNow(huge.options, huge.dependencies), /RESPONSE_TOO_LARGE/);
  assert.equal(huge.posts().length, 0);
  const slow = await fixture();
  const fetchImpl: typeof fetch = async (_input, init) => new Promise((_, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout did not abort')), 100);
    init!.signal!.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('bounded timeout')); }, { once: true });
  });
  await assert.rejects(runIndexNow(slow.options, { ...slow.dependencies, fetchImpl, timeoutMs: 5 }), /bounded timeout/);
  assert.equal(slow.posts().length, 0);
});
