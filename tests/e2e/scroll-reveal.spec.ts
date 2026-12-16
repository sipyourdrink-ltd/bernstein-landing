import { expect, test, type Page } from '@playwright/test';

const article = '/blog/getting-started';
const newsletter = (page: Page) => page.locator('.blog-post-subscribe .scroll-reveal');

test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', route => route.abort());
});

test.describe('before hydration', () => {
  test.use({ javaScriptEnabled: false });

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`newsletter is readable and cannot submit without JS (${reducedMotion})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto(article);
      const section = newsletter(page);
      // Playwright's visibility check alone accepts opacity: 0.
      await expect(section).toHaveCSS('opacity', '1');
      await expect(section.getByText('JavaScript is required to subscribe.')).toBeVisible();
      await expect(section.getByRole('textbox')).toBeDisabled();
      await expect(section.getByRole('button')).toBeDisabled();
      await expect(section.locator('form')).toHaveAttribute('method', 'post');
    });
  }
});

test('keyboard focus is visible immediately, even before the intersection callback', async ({ page }) => {
  await page.addInitScript(() => {
    window.IntersectionObserver = class extends IntersectionObserver {
      override observe(target: Element) {
        if (!target.matches('.scroll-reveal')) super.observe(target);
      }
    };
  });
  await page.goto(article);
  const section = newsletter(page);
  const input = section.getByRole('textbox');
  await expect(input).toBeEnabled();
  await expect(section).toHaveCSS('opacity', '0');
  await input.focus();
  expect(await section.evaluate(el => getComputedStyle(el).opacity)).toBe('1');
  await page.keyboard.press('Tab');
  await expect(section.getByRole('button')).toBeFocused();
  expect(await section.evaluate(el => getComputedStyle(el).opacity)).toBe('1');
});

test('scroll reveals the hydrated form once', async ({ page }) => {
  await page.goto(article);
  const section = newsletter(page);
  await expect(section.getByRole('button')).toBeEnabled();
  await expect(section).toHaveCSS('opacity', '0');
  await section.scrollIntoViewIfNeeded();
  await expect(section).toHaveCSS('opacity', '1');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(section).not.toBeInViewport();
  await expect(section).toHaveCSS('opacity', '1');
});

test('reduced motion keeps the hydrated form visible offscreen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(article);
  const section = newsletter(page);
  await expect(section.getByRole('textbox')).toBeEnabled();
  await expect(section).not.toBeInViewport();
  await expect(section).toHaveCSS('opacity', '1');
  await expect(section).toHaveCSS('transform', 'none');
});
