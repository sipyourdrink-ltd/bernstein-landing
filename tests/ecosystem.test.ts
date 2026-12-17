import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { checkEcosystem, validateEcosystem } from '../scripts/check-ecosystem.mjs';

const data = JSON.parse(readFileSync('data/ecosystem.json', 'utf8'));

test('pinned assets match and siblings omit Bernstein without changing order', () => {
  assert.deepEqual(checkEcosystem().map(item => item.id), ['yople', 'roplu']);
});

test('untrusted, reordered, repeated and tracking destinations fail closed', () => {
  for (const items of [
    [...data].reverse(), [...data, data[0]], data.slice(1),
    data.map((item: object, index: number) => index === 0 ? { ...item, href: 'javascript:alert(1)' } : item),
    data.map((item: object, index: number) => index === 0 ? { ...item, href: 'https://yople.org/?utm_source=test' } : item),
    data.map((item: object, index: number) => index === 0 ? { ...item, id: 'unknown' } : item),
  ]) assert.throws(() => validateEcosystem(items));
});

test('a changed vendored source blocks the build without changing prior output', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'bernstein-ecosystem-'));
  try {
    const lock = JSON.parse(readFileSync('ecosystem.lock.json', 'utf8'));
    writeFileSync(path.join(root, 'ecosystem.lock.json'), JSON.stringify(lock));
    for (const file of Object.keys(lock.files)) {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), readFileSync(file));
    }
    mkdirSync(path.join(root, '.next'));
    writeFileSync(path.join(root, '.next', 'BUILD_ID'), 'last-verified-build');
    writeFileSync(path.join(root, 'data/ecosystem.json'), '[]');
    assert.throws(() => checkEcosystem(root), /ecosystem source drift/);
    assert.equal(readFileSync(path.join(root, '.next', 'BUILD_ID'), 'utf8'), 'last-verified-build');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
