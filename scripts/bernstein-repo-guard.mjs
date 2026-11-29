/**
 * Decide whether the sibling bernstein checkout may feed the prebuild.
 *
 * The extract/sync steps read whatever is checked out at BERNSTEIN_REPO
 * (default `../bernstein`). A deploy that found a feature branch with
 * uncommitted changes there published an MCP card missing released tools
 * and an OpenAPI document carrying unreleased paths. The checkout is
 * trusted only when it is a clean work tree whose HEAD is already
 * contained in the local `origin/main` ref (no fetch is made here).
 *
 * `BERNSTEIN_REPO_ALLOW_UNCLEAN=1` skips every check.
 */
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

function git(repo, args) {
  return spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8' });
}

/**
 * Returns `{ ok: true }` or `{ ok: false, check, detail }`.
 * @param {string} repo
 * @param {Record<string, string | undefined>} [env]
 */
export function checkBernsteinRepo(repo, env = process.env) {
  if (env.BERNSTEIN_REPO_ALLOW_UNCLEAN === '1') return { ok: true, skipped: true };
  if (!existsSync(repo)) return { ok: true, missing: true };

  const inside = git(repo, ['rev-parse', '--is-inside-work-tree']);
  if (inside.status !== 0 || inside.stdout.trim() !== 'true') {
    return { ok: false, check: 'git work tree', detail: 'not a git work tree' };
  }
  const status = git(repo, ['status', '--porcelain']);
  if (status.status !== 0) {
    return { ok: false, check: 'clean tree', detail: 'git status failed' };
  }
  const dirty = status.stdout.split('\n').filter(Boolean).length;
  if (dirty > 0) {
    return { ok: false, check: 'clean tree', detail: `${dirty} uncommitted change(s)` };
  }
  const anc = git(repo, ['merge-base', '--is-ancestor', 'HEAD', 'origin/main']);
  if (anc.status !== 0) {
    return {
      ok: false,
      check: 'HEAD in origin/main',
      detail: 'HEAD is not contained in the local origin/main ref (or the ref is absent)',
    };
  }
  return { ok: true };
}
