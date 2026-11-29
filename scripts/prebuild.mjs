#!/usr/bin/env node
/**
 * Pre-build pipeline.
 *
 * Each step regenerates one machine-readable surface from a source of
 * truth outside the site: the adapter catalogue, the CLI reference, the
 * version stamp, file mtimes for sitemap lastmod. Steps are ordered but
 * independent — a later one never reads an earlier one's output.
 *
 * Some steps ship with the host rather than with this repository (the
 * retrieval index and the comparison dataset are built from data the
 * host holds). Those scripts are absent here by design. A missing step
 * is announced and skipped so a checkout of this repository builds on
 * its own; a step that is present and fails still fails the build.
 *
 * Guard: the steps read the sibling bernstein checkout. A deploy that
 * found a dirty feature branch there shipped an MCP card and OpenAPI
 * document that did not match any release. Unless that checkout is a
 * clean work tree contained in its local origin/main, every step runs
 * against a nonexistent path and keeps the committed data. Override with
 * BERNSTEIN_REPO_ALLOW_UNCLEAN=1.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checkBernsteinRepo } from './bernstein-repo-guard.mjs';

const STEPS = [
  'scripts/build-docs-index.mjs',
  'scripts/extract-adapters.mjs',
  'scripts/extract-cli.mjs',
  'scripts/gen-compare-data.mjs',
  'scripts/sync-mcp-catalog.mjs',
  'scripts/sync-openapi.mjs',
  'scripts/sync-adapter-count.mjs',
  'scripts/sync-version.mjs',
  'scripts/build-source-mtimes.mjs',
];

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = process.env.BERNSTEIN_REPO ?? path.resolve(ROOT, '..', 'bernstein');
const guard = checkBernsteinRepo(repo);
const stepEnv = { ...process.env };
if (!guard.ok) {
  console.warn(
    `prebuild: WARNING bernstein checkout at ${repo} failed check "${guard.check}" (${guard.detail}); ` +
      'steps will keep committed data. Set BERNSTEIN_REPO_ALLOW_UNCLEAN=1 to override.',
  );
  stepEnv.BERNSTEIN_REPO = path.join(ROOT, '.bernstein-repo-unavailable');
}

let skipped = 0;
for (const step of STEPS) {
  if (!existsSync(step)) {
    console.log(`prebuild: skipping ${step} (host-supplied, not in this checkout)`);
    skipped += 1;
    continue;
  }
  console.log(`prebuild: ${step}`);
  const r = spawnSync(process.execPath, [step], { stdio: 'inherit', env: stepEnv });
  if (r.status !== 0) {
    console.error(`prebuild: ${step} exited ${r.status}`);
    process.exit(r.status ?? 1);
  }
}
console.log(`prebuild: ${STEPS.length - skipped}/${STEPS.length} steps ran`);
