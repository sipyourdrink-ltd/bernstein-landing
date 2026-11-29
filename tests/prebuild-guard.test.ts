import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

import { checkBernsteinRepo } from '../scripts/bernstein-repo-guard.mjs';

function git(cwd: string, ...args: string[]) {
  const r = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
}

function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-'));
  const origin = path.join(dir, 'origin.git');
  const work = path.join(dir, 'work');
  spawnSync('git', ['init', '-q', '--bare', '-b', 'main', origin]);
  spawnSync('git', ['clone', '-q', origin, work]);
  git(work, 'config', 'user.email', 't@example.com');
  git(work, 'config', 'user.name', 't');
  git(work, 'config', 'commit.gpgsign', 'false');
  fs.writeFileSync(path.join(work, 'a'), '1');
  git(work, 'add', 'a');
  git(work, 'commit', '-qm', 'one');
  git(work, 'push', '-q', 'origin', 'HEAD:main');
  git(work, 'fetch', '-q', 'origin');
  return { dir, work };
}

test('clean checkout contained in origin/main passes', () => {
  const { work } = fixture();
  assert.deepEqual(checkBernsteinRepo(work, {}), { ok: true });
});

test('missing path passes through (steps keep committed data themselves)', () => {
  assert.equal(checkBernsteinRepo('/nonexistent/bernstein-xyz', {}).ok, true);
});

test('non-git directory fails', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-nogit-'));
  const r = checkBernsteinRepo(d, {});
  assert.equal(r.ok, false);
  assert.equal(r.check, 'git work tree');
});

test('dirty tree fails', () => {
  const { work } = fixture();
  fs.writeFileSync(path.join(work, 'b'), 'x');
  const r = checkBernsteinRepo(work, {});
  assert.equal(r.ok, false);
  assert.equal(r.check, 'clean tree');
});

test('HEAD ahead of origin/main fails', () => {
  const { work } = fixture();
  fs.writeFileSync(path.join(work, 'a'), '2');
  git(work, 'commit', '-qam', 'two');
  const r = checkBernsteinRepo(work, {});
  assert.equal(r.ok, false);
  assert.equal(r.check, 'HEAD in origin/main');
});

test('override env skips all checks', () => {
  const { work } = fixture();
  fs.writeFileSync(path.join(work, 'b'), 'x');
  assert.equal(checkBernsteinRepo(work, { BERNSTEIN_REPO_ALLOW_UNCLEAN: '1' }).ok, true);
});
