#!/usr/bin/env node
/** Review-time refresh from exact public Git blobs; build-time verification is offline. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = 'bernstein.run';
const source = 'sipyourdrink-ltd/seo';
const artifact = 'data/shared-seo.json';
const digest = data => createHash('sha256').update(data).digest('hex');
function verify() {
  const lock = JSON.parse(fs.readFileSync(path.join(root, 'seo.lock.json'), 'utf8'));
  assert.equal(lock.schemaVersion, 1);
  assert.equal(lock.source, source);
  assert.equal(lock.site, site);
  assert.match(lock.ref ?? '', /^[a-f0-9]{40}$/);
  if (process.env.SEO_REF) assert.equal(lock.ref, process.env.SEO_REF);
  assert.deepEqual(Object.keys(lock.files), [artifact]);
  const target = path.join(root, artifact);
  const fd = fs.openSync(target, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  let bytes;
  try {
    assert(fs.fstatSync(fd).isFile(), 'Snapshot must be a regular file');
    assert(fs.realpathSync(target).startsWith(fs.realpathSync(root) + path.sep));
    bytes = fs.readFileSync(fd);
  } finally { fs.closeSync(fd); }
  assert.equal(digest(bytes), lock.files[artifact], 'Snapshot drift; review and refresh');
  const snapshot = JSON.parse(bytes);
  assert.deepEqual(Object.keys(snapshot).sort(), ['jsonLd', 'ref', 'site', 'source']);
  assert.equal(snapshot.source, source);
  assert.equal(snapshot.ref, lock.ref);
  assert.equal(snapshot.site.site, site);
  assert.equal(snapshot.site.origin, 'https://' + site);
  assert.equal(snapshot.site.sitemap.owner, 'consumer', 'Full sitemap remains application-owned');
  assert.equal(snapshot.jsonLd['@context'], 'https://schema.org');
  assert(Array.isArray(snapshot.jsonLd['@graph']));
  return lock.ref;
}
async function refresh() {
  const ref = process.env.SEO_REF;
  assert.match(ref ?? '', /^[a-f0-9]{40}$/, 'Refresh requires the reviewed full SHA');
  const hub = process.env.SEO_LOCAL_DIR;
  assert(hub, 'Refresh requires a local source checkout');
  const git = (...args) => execFileSync('git', ['-C', hub, ...args], {maxBuffer: 8 * 1024 * 1024});
  assert.equal(git('cat-file', '-t', ref).toString().trim(), 'commit');
  git('merge-base', '--is-ancestor', ref, 'origin/main');
  const temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'public-seo-')));
  try {
    const files = ['v1/entities.json', 'v1/ai-bots.json', 'v1/sites/' + site + '.json',
      ...git('ls-tree', '-r', '--name-only', ref, '--', 'generators').toString().trim().split('\n')
        .filter(name => /^generators\/[a-z0-9-]+\.mjs$/.test(name))];
    assert(files.includes('generators/index.mjs'));
    for (const file of files) {
      const out = path.join(temp, file);
      fs.mkdirSync(path.dirname(out), {recursive: true});
      fs.writeFileSync(out, git('show', ref + ':' + file));
    }
    const {buildSiteBundle} = await import(pathToFileURL(path.join(temp, 'generators/index.mjs')).href);
    const bundle = buildSiteBundle(site, {seoRoot: temp});
    const snapshot = {source, ref, site: bundle.site, jsonLd: bundle.jsonLd};
    const bytes = JSON.stringify(snapshot, null, 2) + '\n';
    fs.mkdirSync(path.join(root, 'data'), {recursive: true});
    fs.writeFileSync(path.join(root, artifact), bytes);
    fs.writeFileSync(path.join(root, 'seo.lock.json'), JSON.stringify({
      schemaVersion: 1, source, ref, site, files: {[artifact]: digest(bytes)}
    }, null, 2) + '\n');
    return verify();
  } finally { fs.rmSync(temp, {recursive: true, force: true}); }
}
const args = process.argv.slice(2);
assert(args.length === 0 || args.length === 1 && args[0] === '--check', 'Usage: sync-seo.mjs [--check]');
try {
  const ref = !args.length && process.env.SYNC_SEO === '1' ? await refresh() : verify();
  console.log('sync-seo: verified ' + site + ' at ' + ref);
} catch (error) {
  console.error('sync-seo: ' + error.message);
  process.exitCode = 1;
}
