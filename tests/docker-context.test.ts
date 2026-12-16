import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('container context excludes environment files and local state', () => {
  const rules = readFileSync(new URL('../.dockerignore', import.meta.url), 'utf8')
    .split(/\r?\n/).map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
  for (const rule of [
    '.git', 'node_modules', '.next', '.env', '.env.*', '**/.env', '**/.env.*',
    'secrets.env', '**/secrets.env', '.claude', '.codex', '.sdd', 'preserved', '.archive',
  ]) assert.ok(rules.includes(rule), `missing exclusion: ${rule}`);
  assert.ok(rules.every((rule) => !rule.startsWith('!')), 'exclusions must not be reopened');
  for (const directory of ['app', 'lib', 'public', 'scripts', 'content', 'components']) {
    assert.ok(!rules.includes(directory), `application source must remain: ${directory}`);
  }
});
