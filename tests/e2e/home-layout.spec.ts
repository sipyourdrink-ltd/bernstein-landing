import { expect, test } from '@playwright/test';

for (const width of [320, 390, 561, 768, 1024, 1440]) {
  test(`read the demo and reach a run at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.route('https://**/*', route => route.abort());
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    if (width <= 768) {
      const nav = page.getByRole('navigation', { name: 'Quick links' });
      await expect(nav.getByRole('link')).toHaveCount(7);
      expect(await nav.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
    }

    const gallery = page.locator('#dashboard');
    await expect(gallery).toBeVisible();
    // Read both boxes in one frame. Hydration above the gallery can
    // change the y positions between two separate browser round trips.
    const geometry = await page.evaluate(() => {
      const shots = document.querySelector('#dashboard')!.getBoundingClientRect();
      const run = document.querySelector('#how')!.getBoundingClientRect();
      return { height: shots.height, gap: run.top - shots.bottom };
    });
    expect(geometry.height).toBeLessThan(850);
    expect(geometry.gap).toBeGreaterThanOrEqual(-1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.locator('#faq h3')).toHaveCount(4);

    for (const summary of await page.locator('.v2-right-col summary').all()) {
      await summary.press('Enter');
      await expect(summary.locator('..')).toHaveJSProperty('open', true);
      await summary.press('Space');
      await expect(summary.locator('..')).toHaveJSProperty('open', false);
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test('the dashboard selector still opens originals without scripts', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    await page.goto('/');
    const gallery = page.locator('#dashboard');
    const choices = gallery.getByRole('radio');
    await expect(choices).toHaveCount(5);
    for (const option of await choices.all()) {
      await option.check();
      const link = gallery.locator('a.v2-shot-frame:visible');
      await expect(link).toHaveCount(1);
      const slug = await option.getAttribute('value');
      await expect(link).toHaveAttribute('href', '/screens/webui/' + slug + '-light-2880.webp');
    }
  } finally {
    await page.close();
  }
});
