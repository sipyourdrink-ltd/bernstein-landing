import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const destinations = [
  ['yople', 'https://yople.org/'],
  ['bernstein', 'https://bernstein.run/'],
  ['roplu', 'https://www.roplu.com/infrastructure/'],
];
const sources = {
  'data/ecosystem.json': ['sipyourdrink-ltd/design', 'v1/blocks/ecosystem.json'],
  'public/built-with/roplu.svg': ['sipyourdrink-ltd/design', 'v1/marks/roplu/mark.svg'],
  'public/built-with/yople.svg': ['sipyourdrink-ltd/yople', 'static/favicon.svg'],
};

export function validateEcosystem(items) {
  assert.ok(Array.isArray(items), 'ecosystem must be an array');
  assert.deepEqual(items.map(item => [item.id, item.href]), destinations, 'unexpected ecosystem order or destination');
  for (const item of items) {
    assert.deepEqual(Object.keys(item).sort(), ['href', 'id', 'label']);
    assert.ok(typeof item.label === 'string' && item.label.trim().length > 0, 'missing ecosystem label');
    const url = new URL(item.href);
    assert.ok(url.protocol === 'https:' && !url.search && !url.hash && !url.username && !url.password);
  }
  const siblings = items.filter(item => item.id !== 'bernstein');
  assert.deepEqual(siblings.map(item => item.id), ['yople', 'roplu']);
  return siblings;
}

export function checkEcosystem(root = ROOT) {
  const lock = JSON.parse(readFileSync(path.join(root, 'ecosystem.lock.json'), 'utf8'));
  assert.equal(lock.schemaVersion, 1);
  assert.deepEqual(Object.keys(lock.files).sort(), Object.keys(sources).sort());
  for (const [local, [source, upstream]] of Object.entries(sources)) {
    const entry = lock.files[local];
    assert.equal(entry.source, source);
    assert.equal(entry.upstream, upstream);
    assert.match(entry.ref, /^[a-f0-9]{40}$/);
    assert.match(entry.sha256, /^[a-f0-9]{64}$/);
    const content = readFileSync(path.join(root, local));
    assert.equal(createHash('sha256').update(content).digest('hex'), entry.sha256, `ecosystem source drift: ${local}`);
  }
  assert.equal(lock.files['data/ecosystem.json'].ref, lock.files['public/built-with/roplu.svg'].ref);
  return validateEcosystem(JSON.parse(readFileSync(path.join(root, 'data/ecosystem.json'), 'utf8')));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  checkEcosystem();
  console.log('ecosystem: pinned sources and ordered sibling links verified');
}
