import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { buildSitemapUrls } from '../lib/sitemap.ts';

test('the ecosystem page has one canonical URL dated from its page source', async () => {
  const urls = await buildSitemapUrls({
    posts: [], seedItems: [], readyAdapters: [], compareEntries: [],
    lastModFromSource: async ([path]) => path === 'app/built-with/page.tsx' ? '2026-12-12' : '2026-12-01',
    buildAt: '2026-12-13',
  });
  const entries = urls.filter(item => item.loc === 'https://bernstein.run/built-with');
  assert.deepEqual(entries.map(item => item.lastmod), ['2026-12-12']);
});

test('the ecosystem page serves vector artwork from this origin', async () => {
  const files = [
    'illustrations/hatter.svg', 'built-with/badge.svg', 'built-with/hireex.svg',
    'built-with/patefona.svg', 'built-with/yople.svg', 'built-with/roplu.svg',
  ];
  await Promise.all(files.map(async file => {
    const svg = await readFile('public/' + file, 'utf8');
    assert.match(svg, /<svg\b[^>]*viewBox=/, file);
    assert.doesNotMatch(svg, /<(?:image|script|foreignObject)\b|data:image\//i, file);
  }));
});

test('Works with starts with Yople and Roplu while preserving existing fragments', async () => {
  const page = await readFile('app/built-with/page.tsx', 'utf8');
  const worksWith = page.slice(page.indexOf("id: 'works-with'"), page.indexOf("id: 'plugins'"));
  assert.deepEqual([...worksWith.matchAll(/id="(yople|roplu|patefona)"/g)].map(match => match[1]), ['yople', 'roplu', 'patefona']);
  assert.equal([...page.matchAll(/id="yople"/g)].length, 1);
  for (const id of ['bernstein', 'hireex', 'patefona', 'bernstein-addons']) assert.ok(page.includes(`id="${id}"`));
  for (const id of ['built-with', 'works-with', 'plugins', 'org-kit']) assert.ok(page.includes(`id: '${id}'`));
  const targets = new Set([...page.matchAll(/\b(?:href|source)="([^"]+)"/g)].map(match => match[1]));
  for (const url of [
    'https://yople.org/workflows/disaster-recovery-drill',
    'https://www.roplu.com/cloud-drill/',
    'https://demo.roplu.com/#cloud-drill',
  ]) assert.ok(targets.has(url), `missing exact destination: ${url}`);
  assert.match(worksWith, /Bernstein 4\.0\.0/);
});
