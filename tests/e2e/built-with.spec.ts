import { expect, test } from '@playwright/test';

test('the homepage links to the four studio projects and their sources', async ({ page }) => {
  await page.route('https://**/*', route => route.abort());
  await page.goto('/');
  await page.locator('footer').getByRole('link', { name: 'Built with Bernstein' }).click();
  await expect(page).toHaveURL(/\/built-with$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://bernstein.run/built-with');
  const main = page.getByRole('main');
  await expect(main.getByRole('article')).toHaveCount(4);
  await expect(main.getByRole('heading', { level: 2 })).toHaveText([
    'Bernstein itself.', 'Hireex', 'GlyphShift', 'Patefona',
  ]);
  for (const [name, target] of [
    ['How the refactor worked', '/blog/module-decomposition'],
    ['Development note', 'https://github.com/sipyourdrink-ltd/hireex#built-with'],
    ['RightLayout source', 'https://github.com/chernistry/RightLayout#readme'],
    ['Try the example', 'https://github.com/sipyourdrink-ltd/patefona#companion-manifests-for-bernstein-broadcast'],
    ['Install Bernstein', '/#quick-install'],
  ]) {
    await expect(main.getByRole('link', { name })).toHaveAttribute('href', target);
  }
  await expect(main.locator('#patefona')).toContainText('The live station uses its own scheduler.');
});

for (const width of [320, 768, 1280]) {
  test(`the recursive badge works without JavaScript at ${width}px`, async ({ browser, baseURL }) => {
    const page = await browser.newPage({
      baseURL,
      javaScriptEnabled: false,
      colorScheme: width === 320 ? 'dark' : 'light',
      viewport: { width, height: 800 },
    });
    try {
      await page.goto('/built-with');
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
    } finally {
      await page.close();
    }
  });
}
