import { expect, test, type APIResponse } from '@playwright/test';

function robotsDirectives(response: APIResponse): string[] {
  return response.headersArray()
    .filter(({ name }) => name.toLowerCase() === 'x-robots-tag')
    .flatMap(({ value }) => value.toLowerCase().split(',').map((directive) => directive.trim()));
}

for (const [url, customPage] of [
  ['/__x45-missing-route', true],
  ['/404', true],
  ['/blog/__missing-post', false],
] as const) {
  test(`${url} returns 404 without indexing or a canonical link`, async ({ request }) => {
    const response = await request.get(url, {
      maxRedirects: 0,
      headers: { Accept: 'text/html', 'User-Agent': 'Googlebot' },
    });
    const body = await response.text();

    expect.soft(response.status()).toBe(404);
    const directives = robotsDirectives(response);
    expect.soft(directives).not.toContain('index');
    if (url === '/404') expect.soft(directives).toContain('noindex');
    expect(body).toMatch(/<meta name="robots" content="noindex(?:, follow)?"\s*\/?\s*>/);
    if (customPage) expect(body).toContain('class="not-found"');
    expect(body).not.toMatch(/<link\b[^>]*\brel="canonical"/i);
    expect(response.headers().link ?? '').not.toMatch(/\brel\s*=\s*"?canonical\b/i);
  });
}

test('the homepage keeps its canonical and feed discovery links', async ({ request }) => {
  const response = await request.get('/', {
    maxRedirects: 0,
    headers: { Accept: 'text/html', 'User-Agent': 'Googlebot' },
  });
  expect(response.status()).toBe(200);
  expect(robotsDirectives(response)).not.toContain('noindex');
  const body = await response.text();
  expect(body.match(/<link\b[^>]*\brel="canonical"[^>]*>/g)).toEqual([
    expect.stringMatching(/href="https:\/\/bernstein\.run\/?"/),
  ]);
  expect(body).toMatch(/<link\b(?=[^>]*type="application\/rss\+xml")(?=[^>]*href="https:\/\/bernstein\.run\/rss\.xml")[^>]+>/);
});

test('a real page retains canonical and crawler discovery metadata', async ({ request }) => {
  const response = await request.get('/about', {
    maxRedirects: 0,
    headers: { Accept: 'text/html', 'User-Agent': 'Googlebot' },
  });
  const body = await response.text();

  expect(response.status()).toBe(200);
  expect(robotsDirectives(response)).not.toContain('noindex');
  expect(robotsDirectives(response)).toEqual(expect.arrayContaining([
    'follow', 'max-image-preview:large', 'max-snippet:-1', 'max-video-preview:-1',
  ]));
  expect(body).toContain('<meta name="robots" content="index, follow"');
  expect(body).toContain('<link rel="canonical" href="https://bernstein.run/about"');
  expect(response.headers().link).toContain('<https://bernstein.run/about.md>; rel="alternate"');
  expect(response.headers()['x-ai-content-available']).toBe('true');
});

test('crawler policy and markdown copies stay discoverable without indexing', async ({ request }) => {
  const policy = await request.get('/robots.txt');
  const copy = await request.get('/about.md');

  expect(policy.status()).toBe(200);
  expect(robotsDirectives(policy)).toContain('noindex');
  expect(await policy.text()).toContain('Sitemap: https://bernstein.run/sitemap.xml');
  expect(copy.status()).toBe(200);
  expect(robotsDirectives(copy)).toContain('noindex');
  expect(robotsDirectives(copy)).not.toContain('index');
  expect(copy.headers()['content-type']).toContain('text/markdown');
  expect(copy.headers().link).toContain('<https://bernstein.run/about>; rel="canonical"');
});
