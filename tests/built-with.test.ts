import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { buildSitemapUrls } from '../lib/sitemap.ts';

test('the gallery has one canonical URL dated from its page source', async () => {
  const urls = await buildSitemapUrls({
    posts: [], seedItems: [], readyAdapters: [], compareEntries: [],
    lastModFromSource: async ([path]) => path === 'app/built-with/page.tsx' ? '2026-12-12' : '2026-12-01',
    buildAt: '2026-12-13',
  });
  const entries = urls.filter(item => item.loc === 'https://bernstein.run/built-with');
  assert.deepEqual(entries.map(item => item.lastmod), ['2026-12-12']);
});

test('the gallery serves vector artwork from this origin', async () => {
  const files = [
    'illustrations/hatter.svg', 'built-with/badge.svg', 'built-with/hireex.svg',
    'built-with/glyphshift.svg', 'built-with/patefona.svg',
  ];
  await Promise.all(files.map(async file => {
    const svg = await readFile('public/' + file, 'utf8');
    assert.match(svg, /<svg\b[^>]*viewBox=/, file);
    assert.doesNotMatch(svg, /<(?:image|script|foreignObject)\b|data:image\//i, file);
  }));
});
