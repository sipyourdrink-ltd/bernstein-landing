import { expect, test } from '@playwright/test';
import { homeCopy } from '../../lib/home-copy';
import { introLanguages } from '../../lib/intro-locales';

const translated = introLanguages.filter(locale => locale.id !== 'en');

for (const locale of introLanguages) {
  test(`${locale.lang} has a direct self-canonical homepage and reciprocal alternatives`, async ({ page }) => {
    await page.route('https://**/*', route => route.abort());
    await page.setExtraHTTPHeaders({ 'x-home-locale': 'ru', 'x-intro-locale': 'hi' });
    const response = await page.goto(locale.path);
    expect(response?.status()).toBe(200);
    expect(response?.request().redirectedFrom()).toBeNull();
    await expect(page.locator('html')).toHaveAttribute('lang', locale.lang);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://bernstein.run' + (locale.id === 'en' ? '' : locale.path));
    for (const target of introLanguages) {
      await expect(page.locator(`link[rel="alternate"][hreflang="${target.lang}"]`)).toHaveAttribute('href', 'https://bernstein.run' + (target.id === 'en' ? '' : target.path));
    }
    await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute('href', 'https://bernstein.run');
    await expect(page.locator('a[aria-current="page"][hreflang]')).toHaveText(locale.name);
    if (locale.id !== 'en') expect(response?.headers()['content-language']).toBe(locale.lang);
  });
}

for (const locale of translated) {
  const copy = homeCopy[locale.id as keyof typeof homeCopy];
  for (const width of [320, 375, 768, 1280]) {
    test(`${locale.lang} full content wraps at ${width}px with scripts disabled`, async ({ browser, baseURL }) => {
      const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width, height: 900 }, colorScheme: width === 375 ? 'dark' : 'light' });
      try {
        await page.route('https://**/*', route => route.abort());
        await page.goto(locale.path);
        await expect(page.locator('main h1')).toHaveText(copy.headline.join(' '));
        await expect(page.locator('#faq article')).toHaveCount(4);
        await expect(page.locator('#how li')).toHaveCount(4);
        await expect(page.locator('[data-copy]:visible')).toHaveCount(0);
        await expect(page.locator('[data-dismiss-notice]')).toBeHidden();
        await expect(page.locator('#inquiry-boundary')).toHaveText(copy.inquiryBoundary);
        const siblings = page.getByRole('contentinfo').getByRole('navigation', { name: copy.ecosystem, exact: true }).getByRole('link');
        expect(await siblings.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')))).toEqual(['https://yople.org/', 'https://www.roplu.com/infrastructure/']);
        for (let index = 0; index < 5; index++) {
          await page.locator(`[data-select-shot="${index}"]`).click();
          await expect(page.locator(`#home-shot-${index}`)).toBeVisible();
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      } finally { await page.close(); }
    });
  }

  test(`${locale.lang} copy, gallery, dismissal and newsletter work in the local document`, async ({ page }) => {
    await page.route('https://**/*', route => route.abort());
    await page.route('**/api/notify', route => route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"status":"subscribed"}' }));
    await page.goto(locale.path);
    await page.getByText('pipx', { exact: true }).click();
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('Blocked'); } } });
    });
    await page.locator('[data-copy="home-install-pipx"]').click();
    await expect(page.locator('[data-copy-status]')).toHaveText(copy.copyUnavailable);
    expect(await page.evaluate(() => getSelection()?.toString())).toBe('pipx install bernstein');
    const opener = page.locator('[data-open-shot="0"]');
    await opener.click();
    const dialog = page.getByRole('dialog', { name: copy.gallery });
    await expect(dialog).toBeVisible();
    await page.getByRole('button', { name: copy.next, exact: true }).click();
    await expect(page.locator('[data-dialog-caption]')).toHaveText(copy.screenDescriptions[1]);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await page.getByRole('button', { name: copy.dismiss }).click();
    await page.reload();
    await expect(page.locator('#beta-notice')).toBeHidden();
    await expect(page.getByText(copy.support, { exact: false })).toBeVisible();
    await page.getByLabel(copy.email, { exact: true }).fill('reader@example.test');
    await page.getByRole('button', { name: copy.subscribe, exact: true }).click();
    await expect(page.locator('[data-newsletter-status]')).toHaveText(copy.thanks);
    await expect(page.locator('.home-inquiry')).toHaveAttribute('action', '/#ask');
    await expect(page.locator('.home-inquiry input')).toHaveAttribute('lang', 'en');
    await page.route('**/api/ask', route => route.abort());
    const question = 'How do I verify a receipt?';
    await page.getByLabel(copy.inquiryLabel, { exact: true }).fill(question);
    await page.getByRole('button', { name: copy.inquirySubmit, exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    expect(new URL(page.url()).searchParams.get('q')).toBe(question);
    expect(new URL(page.url()).hash).toBe('#ask');
  });
}
