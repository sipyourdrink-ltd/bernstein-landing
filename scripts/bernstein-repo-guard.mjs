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
import { existsSync, realpathSync } from 'node:fs';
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
  // git walks up to an enclosing repository when `repo` has no .git of
  // its own; every later check would then describe the parent instead.
  // Strip only the line ending: realpathSync('') resolves to cwd, and a
  // path that vanishes mid-check throws, so both count as "not the root".
  const notRoot = { ok: false, check: 'git work tree', detail: 'path is not the root of a git work tree' };
  const top = git(repo, ['rev-parse', '--show-toplevel']);
  const topPath = top.status === 0 ? top.stdout.replace(/\r?\n$/, '') : '';
  if (!topPath) return notRoot;
  try {
    if (realpathSync(topPath) !== realpathSync(repo)) return notRoot;
  } catch {
    return notRoot;
  }
  // Explicit flag: a `status.showUntrackedFiles=no` config would otherwise
  // hide untracked schemas and manifests that the sync steps glob.
  const status = git(repo, ['status', '--porcelain', '--untracked-files=normal']);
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
