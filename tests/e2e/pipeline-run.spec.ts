import { expect, test, type Page } from '@playwright/test';

async function openRail(page: Page) {
  await page.route('https://**/*', route => route.abort());
  await page.goto('/');
  const rail = page.locator('#how');
  const loop = rail.getByRole('button', { name: 'Loop or stop animation' });
  const running = rail.locator('.v2-rail-run[data-frame]');
  await page.evaluate(() => document.fonts.ready);
  await rail.scrollIntoViewIfNeeded();
  await expect(loop).toBeEnabled();
  await expect(loop).toHaveAttribute('aria-pressed', 'false');
  await expect(rail.getByRole('img', { name: /Red Queen and Alice/ })).toBeVisible();
  await expect(running).toHaveCount(0);
  return { rail, loop, running, stages: rail.getByRole('listitem') };
}

test('each stage previews a stride and settles without moving the layout', async ({ page }) => {
  const { rail, stages, running, loop } = await openRail(page);
  await expect(stages).toHaveCount(4);
  const height = await rail.evaluate(el => el.getBoundingClientRect().height);
  for (const stage of await stages.all()) {
    await stage.hover({ position: { x: 10, y: 10 } });
    await stage.hover();
    await expect(running.locator('svg[data-run-frame]')).toBeVisible();
    await expect(loop).toHaveAttribute('aria-pressed', 'false');
    expect(await rail.evaluate(el => el.getBoundingClientRect().height)).toBe(height);
    await expect(running).toHaveCount(0);
  }
});

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('only the toggle loops the animation, then a second tap stops it', async ({ page }) => {
    const { stages, loop, running } = await openRail(page);
    await stages.first().tap();
    await expect(running).toHaveCount(0);
    await loop.tap();
    await expect(loop).toHaveAttribute('aria-pressed', 'true');
    await expect(loop).toHaveText('stop');
    // Observe a wrap around the ten-frame cycle without assuming an exact frame time.
    await expect(running).toHaveAttribute('data-frame', /^[6-9]$/);
    await expect(running).toHaveAttribute('data-frame', /^[0-3]$/);
    await loop.tap();
    await expect(loop).toHaveAttribute('aria-pressed', 'false');
    await expect(running).toHaveCount(0);
    await expect(loop).toHaveText('loop');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});

test('reduced motion allows explicit keyboard playback only and Escape stops it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { stages, running, loop } = await openRail(page);
  await stages.first().hover();
  await stages.last().hover();
  await expect(running).toHaveCount(0);
  await loop.press('Space');
  await expect(loop).toHaveAttribute('aria-pressed', 'true');
  await expect(running).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(running).toHaveCount(0);
  await expect(loop).toHaveAttribute('aria-pressed', 'false');
  await expect(loop).toBeFocused();
});

test('a loop sleeps offscreen and respects a change in motion preference', async ({ page }) => {
  const { rail, running, loop } = await openRail(page);
  await loop.click();
  await expect(running).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(running).toHaveCount(0);
  await expect(loop).toHaveAttribute('aria-pressed', 'true');
  await rail.scrollIntoViewIfNeeded();
  await expect(running).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(running).toHaveCount(0);
  await expect(loop).toHaveAttribute('aria-pressed', 'false');
});
