import { expect, test } from '@playwright/test';

test('both legal sitemap URLs resolve to indexable, self-canonical pages', async ({ request }) => {
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  for (const path of ['/privacy', '/terms']) {
    const url = 'https://bernstein.run' + path;
    expect(xml.split('<loc>' + url + '</loc>')).toHaveLength(2);
    const page = await request.get(path, { maxRedirects: 0, headers: { 'User-Agent': 'Googlebot' } });
    expect(page.status()).toBe(200);
    expect(page.headers()['x-robots-tag'] ?? '').not.toMatch(/\bnoindex\b/i);
    const body = await page.text();
    expect(body).toContain('<link rel="canonical" href="' + url + '"');
    expect(body).toContain('<meta name="robots" content="index, follow"');
    expect(body).not.toMatch(/<meta name="robots" content="[^"]*\bnoindex\b/i);
  }
});
