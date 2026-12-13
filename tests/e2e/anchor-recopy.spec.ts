import { expect, test } from '@playwright/test';

test('copying a section again renews a single confirmation and clears its spacing', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.route('https://**/*', route => route.abort());
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => {} },
    });
  });
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.goto('/blog/bernstein-org-kit');
  await page.evaluate(() => document.fonts.ready);
  const link = page.locator('.anchor-link').first();
  const toast = link.locator('[aria-live]');
  const heading = link.locator('..');
  await link.focus();
  await heading.evaluate(el => {
    const top = document.querySelector('body > header')!.getBoundingClientRect().bottom;
    window.scrollBy({ top: el.getBoundingClientRect().top - top - 1, behavior: 'instant' });
  });
  await page.clock.pauseAt(new Date('2026-01-01T00:05:00Z'));
  await link.evaluate(el => (el as HTMLElement).click());
  await expect(toast).toHaveText('Link copied');
  await expect(heading).toHaveAttribute('data-anchor-toast-below', '');
  await page.clock.fastForward(900);
  await link.evaluate(el => (el as HTMLElement).click());
  await page.clock.fastForward(850);
  await page.evaluate(() => window.dispatchEvent(new Event('scroll')));
  await expect(toast).toHaveText('Link copied', { timeout: 1000 });
  await page.clock.fastForward(800);
  await expect(toast).toBeEmpty();
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await expect(heading).not.toHaveAttribute('data-anchor-toast-below');
  expect(await heading.evaluate(el => (el as HTMLElement).style.getPropertyValue('--anchor-toast-space'))).toBe('');
});

test('a denied clipboard keeps keyboard and pointer navigation and clears old feedback', async ({ page }) => {
  await page.route('https://**/*', route => route.abort());
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => {
        document.body.dataset.attempt = String(Number(document.body.dataset.attempt ?? 0) + 1);
        if (!document.body.dataset.allow) throw new DOMException('No clipboard', 'NotAllowedError');
      } },
    });
  });
  await page.goto('/blog/bernstein-org-kit');
  const link = page.locator('.anchor-link').first();
  const toast = link.locator('[aria-live]');
  const target = page.url() + await link.getAttribute('href');
  await link.focus();
  await link.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-attempt', '1');
  await expect(page).toHaveURL(target, { timeout: 1500 });
  await expect(toast).toBeEmpty();
  await page.evaluate(() => { document.body.dataset.allow = 'yes'; });
  await link.press('Enter');
  await expect(toast).toHaveText('Link copied');
  await page.evaluate(() => {
    delete document.body.dataset.allow;
    history.replaceState(null, '', location.pathname);
  });
  await link.click();
  await expect(page.locator('body')).toHaveAttribute('data-attempt', '3');
  await expect(page).toHaveURL(target);
  await expect(toast).toBeEmpty();
  await expect(link.locator('..')).not.toHaveAttribute('data-anchor-toast-below');
});

test('out-of-order clipboard failures cannot overwrite the latest section or toast', async ({ page }) => {
  await page.route('https://**/*', route => route.abort());
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => new Promise<void>((resolve, reject) => {
        const count = Number(document.body.dataset.attempt ?? 0) + 1;
        document.body.dataset.attempt = String(count);
        if (count === 3) return resolve();
        window.addEventListener('deny-copy-' + count, () => reject(new DOMException('No clipboard', 'NotAllowedError')), { once: true });
      }) },
    });
  });
  await page.goto('/blog/bernstein-org-kit');
  const links = page.locator('.anchor-link');
  const latest = links.nth(1);
  const target = page.url() + await latest.getAttribute('href');
  await links.first().press('Enter');
  await latest.press('Enter');
  await page.evaluate(() => window.dispatchEvent(new Event('deny-copy-1')));
  expect(new URL(page.url()).hash).toBe('');
  await latest.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-attempt', '3');
  await expect(latest.locator('[aria-live]')).toHaveText('Link copied');
  await page.evaluate(() => window.dispatchEvent(new Event('deny-copy-2')));
  await expect(page).toHaveURL(target);
  await expect(latest.locator('[aria-live]')).toHaveText('Link copied');
});
