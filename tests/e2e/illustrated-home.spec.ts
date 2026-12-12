import { expect, test } from '@playwright/test';

for (const width of [320, 390, 768, 1440]) {
  test('illustrated home keeps install and the four stages accessible at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('https://**/*', route => route.abort());
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    const hero = page.locator('.v2-hero-lede');
    const lion = hero.getByRole('img', { name: /lion and a unicorn/i });
    await expect(lion).toHaveAttribute('src', '/illustrations/lion-unicorn.svg');
    await expect(lion).toHaveAttribute('loading', 'eager');
    await expect(hero.getByRole('link', { name: 'open the live demo' }))
      .toHaveAttribute('href', 'https://demo.bernstein.run/');
    const install = page.locator('#quick-install');
    await expect(install.getByRole('radio', { name: 'Agent prompt' })).toBeChecked();
    const layout = await page.evaluate(() => {
      const bounds = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const intro = bounds('.v2-hero-lede');
      const panel = bounds('#quick-install');
      return {
        after: panel.top >= intro.bottom && bounds('#ask').top >= panel.bottom,
        fullWidth: Math.abs(panel.width - intro.width) < 1,
        adjacent: bounds('.v2-hero-art').left >= bounds('#hero-heading').right,
      };
    });
    expect(layout).toEqual({ after: true, fullWidth: true, adjacent: width > 720 });

    const pipeline = page.locator('#how');
    const queen = pipeline.getByRole('img', { name: /Red Queen and Alice/ });
    await expect(queen).toHaveAttribute('src', '/illustrations/red-queen.svg');
    await expect(queen).toHaveAttribute('loading', 'lazy');
    await expect(pipeline.getByRole('listitem')).toHaveCount(4);
    await expect(pipeline.getByRole('link', { name: 'follow your first run' }))
      .toHaveAttribute('href', 'https://docs.bernstein.run/en/latest/getting-started/first-run/');
    await queen.scrollIntoViewIfNeeded();
    for (const image of [lion, queen]) {
      await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
