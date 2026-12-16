import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';

const script = 'scripts/patch-next-semver.mjs';
const entry = 'node_modules/next/dist/compiled/semver/index.js';
const scanner = 'node_modules/semver/internal/trim-comparator-whitespace.js';

function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'next-semver-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const file of [
    script, entry, scanner, 'node_modules/next/dist/compiled/semver/package.json',
    'node_modules/next/package.json', 'node_modules/semver/package.json',
    'node_modules/semver/internal/constants.js', 'node_modules/semver/LICENSE',
  ]) {
    cpSync(join(import.meta.dirname, '..', file), join(root, file));
  }
  const run = (...args: string[]) => spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' });
  return { root, bundle: join(root, entry), run };
}

test('the backport preserves Next version checks, Range API and normal comparator spacing', t => {
  const { bundle, run } = fixture(t);
  const first = run();
  assert.equal(first.status, 0, first.stderr);
  const inode = statSync(bundle).ino;
  const repeat = run();
  assert.equal(repeat.status, 0, repeat.stderr);
  assert.equal(statSync(bundle).ino, inode);

  const semver = createRequire(import.meta.url)(bundle);
  const expression = '>=  1.2.3 <\t2.0.0';
  const range = new semver.Range(expression);
  assert.equal(range.raw, expression);
  assert.equal(range.test('1.8.0'), true);
  assert.equal(range.test('2.0.0'), false);
  assert.equal(semver.satisfies('1.2.4-beta.1', '^1.2.3'), false);
  assert.equal(semver.satisfies('1.2.4', '^1.2.3 || 3.x'), true);
  assert.equal(semver.satisfies('3.3.0', '^1.2.3 || 3.x'), true);
  assert.equal(semver.satisfies('1.3.0', '1.2.0 - 1.4.0'), true);
  assert.equal(semver.validRange('> 1.2.3'), '>1.2.3');
  assert.equal(semver.satisfies('22.24.0', '>=10.12.0'), true);
  assert.equal(semver.satisfies('22.24.0', '>=24.13.1'), false);
  assert.equal(semver.gte('5.6.0', '5.5.0'), true);
  assert.equal(semver.lt('5.5.0', '5.6.0'), true);
  assert.equal(semver.parse('16.5.2').patch, 2);
});

test('unknown package versions or bundle contents block the build without overwriting files', t => {
  const { root, bundle, run } = fixture(t);
  const manifest = join(root, 'node_modules/next/package.json');
  const original = readFileSync(manifest);
  const before = readFileSync(bundle);
  writeFileSync(manifest, JSON.stringify({ name: 'next', version: '16.5.3' }));
  const version = run();
  assert.notEqual(version.status, 0);
  assert.match(version.stderr, /Unexpected next package/);
  assert.deepEqual(readFileSync(bundle), before);
  writeFileSync(manifest, original);
  writeFileSync(bundle, '// different compiled bundle\n');
  const changed = run();
  assert.notEqual(changed.status, 0);
  assert.match(changed.stderr, /Unexpected installed bundle/);
  assert.equal(readFileSync(bundle, 'utf8'), '// different compiled bundle\n');
});

test('standalone verification rejects missing helpers even when the build tree has a copy', t => {
  const { root, run } = fixture(t);
  const apply = run();
  assert.equal(apply.status, 0, apply.stderr);
  const standalone = join(root, '.next/standalone');
  cpSync(join(root, 'node_modules'), join(standalone, 'node_modules'), { recursive: true });
  const verify = run('--verify-standalone');
  assert.equal(verify.status, 0, verify.stderr);
  writeFileSync(join(standalone, scanner), '// changed helper\n');
  const changed = run('--verify-standalone');
  assert.notEqual(changed.status, 0);
  assert.match(changed.stderr, /Unexpected scanner/);
  rmSync(join(standalone, scanner));
  const incomplete = run('--verify-standalone');
  assert.notEqual(incomplete.status, 0);
  assert.match(incomplete.stderr, /Unexpected helper paths/);
});
