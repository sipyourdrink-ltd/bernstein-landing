import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mahler2 } from '../lib/mahler2.ts';

const base = { state: 'expected', expectedDate: '2026-12-31', pageUrl: 'https://mahler2.bernstein.run/', downloadUrl: '' };
test('expected is a page link with a date in each locale', () => {
  for (const locale of ['en', 'ru', 'zh-hans', 'hi'] as const) {
    const item = mahler2(locale, base)!;
    assert.equal(item.href, base.pageUrl);
    assert.equal(item.state, 'expected');
    assert.ok(item.dateLabel.includes('2026'));
  }
});
test('hidden and invalid release configurations do not advertise a download', () => {
  assert.equal(mahler2('en', { ...base, state: 'hidden' }), null);
  assert.equal(mahler2('en', { ...base, state: 'released' }), null);
  assert.equal(mahler2('en', { ...base, state: 'expected', expectedDate: '2026-02-30' }), null);
  assert.equal(mahler2('en', { ...base, state: 'released', downloadUrl: 'javascript:alert(1)' }), null);
});
test('released requires an explicit HTTPS artifact URL', () => {
  const url = 'https://example.test/Mahler2.dmg';
  const item = mahler2('en', { ...base, state: 'released', downloadUrl: url })!;
  assert.equal(item.href, url);
  assert.equal(item.state, 'released');
});
