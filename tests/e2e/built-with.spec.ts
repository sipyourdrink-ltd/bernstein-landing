import { expect, test } from '@playwright/test';

const canonical = 'https://bernstein.run/built-with';
const sections = ['Built with', 'Works with', 'Plugins & add-ons', 'From the Bernstein Org Kit'];

for (const width of [609, 769, 929]) {
  test(`keyboard focus keeps enlarged menu labels visible at ${width}px`, async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width, height: 800 } });
    try {
      await page.route('https://**/*', route => route.abort());
      await page.goto('/built-with');
      await page.evaluate(async () => {
        document.documentElement.style.fontSize = '200%';
        await document.fonts.ready;
      });
      const links = page.getByRole('navigation', { name: width < 769 ? 'Quick links' : 'Primary', exact: true }).getByRole('link');
      await expect(links).toHaveCount(7);
      await links.first().focus();
      for (const direction of ['forward', 'backward'] as const) {
        const indices = direction === 'forward' ? [0, 1, 2, 3, 4, 5, 6] : [5, 4, 3, 2, 1, 0];
        for (const index of indices) {
          if (direction === 'backward' || index > 0) {
            await page.keyboard.press(direction === 'forward' ? 'Tab' : 'Shift+Tab');
          }
          const link = links.nth(index);
          await expect(link).toBeFocused();
          // Measure the real focused label without scrolling it into view for the test.
          await expect.poll(() => link.evaluate(el => {
            const nav = el.closest('nav')!.getBoundingClientRect();
            const range = document.createRange();
            range.selectNodeContents(el);
            const label = range.getBoundingClientRect();
            return Math.max(0, Math.min(nav.right, label.right) - Math.max(nav.left, label.left)) / label.width;
          })).toBeGreaterThanOrEqual(0.99);
        }
      }
    } finally {
      await page.close();
    }
  });
}

test('the existing URL serves Ecosystem directly with matching metadata', async ({ page }) => {
  await page.route('https://**/*', route => route.abort());
  const response = await page.goto('/built-with');
  expect(response?.status()).toBe(200);
  expect(response?.request().redirectedFrom()).toBeNull();
  await expect(page).toHaveTitle('Ecosystem');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical);
  const description = await page.locator('meta[name="description"]').getAttribute('content') ?? '';
  for (const topic of ['Bernstein', 'Hireex', 'Patefona', 'add-on']) expect(description).toContain(topic);
  for (const [attribute, prefix] of [['property', 'og'], ['name', 'twitter']]) {
    const meta = (field: string) => page.locator(`meta[${attribute}="${prefix}:${field}"]`);
    await expect(meta('title')).toHaveAttribute('content', 'Ecosystem');
    await expect(meta('description')).toHaveAttribute('content', description);
    await expect(meta('image')).toHaveAttribute('content', 'https://bernstein.run/api/og?title=Ecosystem');
    await expect(meta('image:alt')).toHaveAttribute('content', 'Ecosystem');
  }
  const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
  const breadcrumb = schemas.map(text => JSON.parse(text)).find(data => data['@type'] === 'BreadcrumbList');
  expect(breadcrumb?.itemListElement.at(-1)).toMatchObject({ name: 'Ecosystem', item: canonical });
});

test('the footer leads to development credits, companion examples and add-ons', async ({ page }) => {
  await page.route('https://**/*', route => route.abort());
  await page.goto('/');
  const ecosystem = page.locator('footer').getByRole('link', { name: 'Ecosystem', exact: true });
  await expect(ecosystem).toHaveAttribute('href', '/built-with');
  await ecosystem.click();
  await expect(page).toHaveURL(/\/built-with$/);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(['Ecosystem']);
  await expect(main.getByRole('heading', { level: 2 })).toHaveText(sections);
  await expect(main.getByRole('article')).toHaveCount(5);
  const cards = (name: string) => main.getByRole('region', { name, exact: true }).getByRole('heading', { level: 3 });
  await expect(cards('Built with')).toHaveText(['Bernstein itself.', 'Hireex']);
  await expect(cards('Works with')).toHaveText(['Patefona']);
  await expect(cards('Plugins & add-ons')).toHaveText(['bernstein-addons']);
  await expect(cards('From the Bernstein Org Kit')).toHaveText(['Yople']);
  const yople = main.getByRole('article', { name: 'Yople', exact: true });
  await expect(yople.locator('p')).toHaveText(
    'Yople is an open library of workflows for people and AI agents. ' +
    'It adapts the Bernstein Org Kit workflow collection for independent use.',
  );
  await expect(yople.getByRole('link', { name: 'Yople', exact: true })).toHaveAttribute('href', 'https://yople.org');
  await expect(yople.getByRole('link', { name: 'License and credits' })).toHaveAttribute('href', 'https://yople.org/attribution');

  const github = 'https://github.com/sipyourdrink-ltd';
  const addons = `${github}/bernstein-addons/blob/ef64926c70498092e9911cbaa079976c16c4e35d`;
  for (const [name, target] of [
    ['How the refactor worked', '/blog/module-decomposition'],
    ['Hireex', 'https://hireex.ai/'],
    ['Development note', `${github}/hireex/blob/11ac1bc2a065ca1f4bdda6f4d5bddd4c7760b712/README.md#built-with`],
    ['Patefona', 'https://patefona.com/'],
    ['Try the example', `${github}/patefona/blob/bc2c7da9ffa477c307508209b9b9596e00a14178/README.md#companion-manifests-for-bernstein-broadcast`],
    ['attest and verify-receipt commands', `${addons}/plugins/broadcast/README.md#command-line`],
    ['bernstein-addons', `${github}/bernstein-addons`],
    ['Browse the packages', `${addons}/README.md#bernstein-addons`],
    ['Install Bernstein', '/#quick-install'],
  ]) {
    await expect(main.getByRole('link', { name, exact: true })).toHaveAttribute('href', target);
  }
  await expect(main.locator('#hireex')).toContainText('optional for development');
  await expect(main.locator('#patefona')).toContainText('The live station uses its own scheduler.');
  await expect(main.locator('#bernstein-addons')).toContainText('its own version and installation requirements');
});

for (const width of [320, 768, 1280]) {
  test(`category jumps and the recursive badge work without JavaScript at ${width}px`, async ({ browser, baseURL }) => {
    const page = await browser.newPage({
      baseURL,
      javaScriptEnabled: false,
      colorScheme: width === 320 ? 'dark' : 'light',
      viewport: { width, height: 800 },
    });
    try {
      await page.goto('/built-with');
      const jumps = page.getByRole('navigation', { name: 'Ecosystem sections' });
      for (const name of sections) {
        const jump = jumps.getByRole('link', { name, exact: true });
        await jump.press('Enter');
        await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeFocused();
        await page.goBack();
        await expect(page).toHaveURL(/\/built-with$/);
      }
      const note = page.getByText('Yes, this Bernstein.');
      await expect(note).toBeHidden();
      const badge = page.getByRole('link', { name: /What built Bernstein/ });
      await badge.focus();
      await badge.press('Enter');
      await expect(page).toHaveURL(/\/built-with#bernstein$/);
      await expect(note).toBeVisible();
      await expect(page.locator('#bernstein')).toBeFocused();
      await expect(page.getByRole('img', { name: /The Hatter/ })).toHaveAttribute('src', '/illustrations/hatter.svg');
      for (const img of await page.locator('main img').all()) {
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await page.goBack();
      await expect(note).toBeHidden();
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    } finally {
      await page.close();
    }
  });
}
