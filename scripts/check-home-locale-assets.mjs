import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const lock = JSON.parse(readFileSync(new URL('data/home-locale-assets.json', root), 'utf8'));
assert.equal(lock.source, 'sipyourdrink-ltd/bernstein-landing');
assert.match(lock.ref, /^[a-f0-9]{40}$/);
assert.equal(Object.keys(lock.files).length, 6);
for (const [local, file] of Object.entries(lock.files)) {
  assert.match(local, /^public\/home-fonts\/[^/]+$/);
  assert.match(file.upstream, /^lib\/fonts\/spines\/[^/]+$/);
  for (const name of [local, file.upstream]) {
    assert.equal(createHash('sha256').update(readFileSync(new URL(name, root))).digest('hex'), file.sha256, `Font source drift: ${name}`);
  }
}
console.log('Localized homepage fonts and original licenses verified');
