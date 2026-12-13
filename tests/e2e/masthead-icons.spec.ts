import { expect, test } from '@playwright/test';
import { SYD_ICON_BODIES } from '../../components/icons/syd-icons';

test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (route) => route.abort());
});

test('all mobile quick links fit, including the focused GitHub link', async ({ page, browserName }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Quick links' });
  const links = nav.getByRole('link');
  for (const width of [320, 375, 390, 480, 481, 608, 609, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    await expect(links).toHaveText(['Install', 'Demo', 'Verify', 'Plugins', 'Docs', 'Ask', 'GitHub']);
    expect(await nav.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await links.first().focus();
    for (let i = 0; i < 7; i++) {
      if (i) await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
      const link = links.nth(i);
      await expect(link).toBeFocused();
      const fits = await link.evaluate(el => {
        const rect = el.getBoundingClientRect();
        const strip = el.closest('nav')!.getBoundingClientRect();
        return rect.width >= 44 && rect.height >= 44 &&
          rect.left >= strip.left - 1 && rect.right <= strip.right + 1 &&
          rect.top >= strip.top - 1 && rect.bottom <= strip.bottom + 1;
      });
      expect(fits, 'link ' + i + ' at ' + width + 'px').toBe(true);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(nav).toBeHidden();
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
});

test('enlarged quick links keep their text hit targets and tab order', async ({ page, browserName }) => {
  await page.goto('/');
  await page.addStyleTag({ content: '.nav-mobile-strip a { font-size: 24px !important; }' });
  const links = page.getByRole('navigation', { name: 'Quick links' }).getByRole('link');
  const labels = ['Install', 'Demo', 'Verify', 'Plugins', 'Docs', 'Ask', 'GitHub'];

  for (const width of [320, 390, 608, 609]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    await expect(links).toHaveText(labels);
    await links.first().focus();

    for (const [index, label] of labels.entries()) {
      if (index) await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
      const link = links.nth(index);
      await expect(link).toBeFocused();
      // Partly visible links can receive focus before a browser scrolls the strip.
      await link.scrollIntoViewIfNeeded();
      const hitTarget = await link.evaluate(element => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const text = range.getBoundingClientRect();
        const target = element.getBoundingClientRect();
        const centerY = text.top + text.height / 2;
        const hit = (x: number) => document.elementFromPoint(x, centerY)?.closest('a') === element;
        return target.width >= 44 && target.height >= 44 &&
          text.left >= target.left - 0.5 && text.right <= target.right + 0.5 &&
          hit(text.left + 1) && hit(text.right - 1);
      });
      expect(hitTarget, `${label} at ${width}px`).toBe(true);
    }
  }
});

test('blog links use shared glyphs and keep their destinations and copy feedback', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (value: string) => { document.body.dataset.copied = value; } },
    });
  });
  await page.goto('/');
  const allPosts = page.getByRole('link', { name: 'Read all field notes' });
  await expect(allPosts).toHaveAttribute('href', '/blog');
  const arrow = allPosts.locator('svg');
  await expect(arrow).toHaveAttribute('aria-hidden', 'true');
  await expect(arrow).toHaveAttribute('width', '13');
  expect(await arrow.locator('path').getAttribute('d')).toBe(SYD_ICON_BODIES['arrow-right'].split('"')[1]);

  await page.goto('/blog/bernstein-org-kit');
  const link = page.locator('.anchor-link').first();
  const name = await link.getAttribute('aria-label');
  const hash = await link.getAttribute('href');
  expect(name).toMatch(/^Copy link to /);
  expect(hash).toMatch(/^#.+/);
  const target = page.url() + hash;
  const glyph = link.locator('svg');
  await expect(glyph).toHaveAttribute('width', '14');
  await expect(glyph).toHaveAttribute('focusable', 'false');
  await expect(glyph).toHaveAttribute('aria-hidden', 'true');
  const path = glyph.locator('path');
  const chain = SYD_ICON_BODIES['link-simple'].split('"')[1];
  await expect(path).toHaveAttribute('d', chain);
  await link.focus();
  await link.press('Enter');
  await expect(page).toHaveURL(target);
  await expect(page.locator('body')).toHaveAttribute('data-copied', target);
  await expect(link).toHaveAttribute('aria-label', name!);
  await expect(link.locator('[aria-live]')).toHaveText('Link copied');
  await expect(path).toHaveAttribute('d', SYD_ICON_BODIES.check.split('"')[1]);
  await expect(path).toHaveAttribute('d', chain);
});
