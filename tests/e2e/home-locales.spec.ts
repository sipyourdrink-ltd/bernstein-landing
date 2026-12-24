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
    await expect(page.locator('header .nav-inner .home-language-links a')).toHaveCount(4);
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
    await page.getByRole('radio', { name: 'pipx', exact: true }).click();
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

  test(`${locale.lang} a late copy failure preserves focus and explains how to open the preview`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('https://**/*', route => route.abort());
    await page.goto(locale.path);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => new Promise((_, reject) => {
          document.addEventListener('test-reject-copy', () => reject(new Error('denied')), { once: true });
        }) },
      });
    });
    const panel = page.locator('#quick-install');
    const button = panel.locator('.quick-copy');
    const preview = panel.locator('[data-quick-text]');
    const status = panel.locator('[data-copy-status]');
    await button.press('Space');
    await expect(button).toBeFocused();
    await page.keyboard.press('Tab');
    const next = await page.locator(':focus').elementHandle();
    expect(await next?.evaluate(node => {
      const { top, bottom } = node.getBoundingClientRect();
      return node !== document.body && node !== document.querySelector('.quick-copy') && top >= -1 && bottom <= innerHeight + 1;
    })).toBe(true);
    await page.evaluate(() => document.dispatchEvent(new Event('test-reject-copy')));
    await expect(status).toHaveText(copy.copyUnavailableHidden);
    await expect(preview).toBeHidden();
    expect(await next?.evaluate(node => {
      const { top, bottom } = node.getBoundingClientRect();
      return node === document.activeElement && top >= -1 && bottom <= innerHeight + 1;
    })).toBe(true);
    await panel.getByRole('button', { name: copy.showPrompt }).click();
    await expect(preview).toBeVisible();
    await expect(status).toBeEmpty();
    await panel.getByRole('radio', { name: copy.agentPrompt }).press('Space');
    await expect(preview).toBeVisible();
  });
}

test('changing methods leaves a new localized copy available before the previous one finishes', async ({ page }) => {
  await page.route('https://**/*', route => route.abort());
  await page.goto('/ru');
  await page.evaluate(() => {
    let attempts = 0;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => new Promise<void>((resolve, reject) => {
        const attempt = ++attempts;
        document.body.dataset.testCopyAttempts = String(attempt);
        document.addEventListener(`test-resolve-copy-${attempt}`, () => resolve(), { once: true });
        document.addEventListener(`test-reject-copy-${attempt}`, () => reject(new Error('denied')), { once: true });
      }) },
    });
  });
  const panel = page.locator('#quick-install');
  const copy = panel.locator('.quick-copy');
  await copy.press('Space');
  await panel.getByRole('radio', { name: 'pipx' }).click();
  await panel.getByRole('radio', { name: homeCopy.ru.agentPrompt }).click();
  await copy.press('Space');
  await expect(page.locator('body')).toHaveAttribute('data-test-copy-attempts', '2');
  await page.evaluate(() => document.dispatchEvent(new Event('test-reject-copy-1')));
  await expect(copy).toHaveAttribute('aria-busy', 'true');
  await page.evaluate(() => document.dispatchEvent(new Event('test-resolve-copy-2')));
  await expect(panel.locator('[data-copy-status]')).toHaveText(homeCopy.ru.copied);
  await expect(copy).not.toHaveAttribute('aria-busy', 'true');
});

// A translation previously navigated to a narrow, text-only template. Compare
// rendered geometry after following the real language links, including back
// to English. Line counts and section heights may vary between scripts.
for (const width of [375, 768, 820, 901, 990, 991, 1024, 1719]) {
  test(`language switching preserves the homepage layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 980 });
    await page.route('https://**/*', route => route.abort());
    await page.route('**/api/stats', route => route.fulfill({ json: { stars: 1234 } }));
    await page.goto('/');
    let reference: number[] | undefined;
    const [english, ...others] = introLanguages;
    for (const [step, locale] of [english, ...others, english].entries()) {
      if (step) await page.locator(`.home-language-links [hreflang="${locale.lang}"]`).click();
      await expect(page.locator('html')).toHaveAttribute('lang', locale.lang);
      await expect(page.locator('.home-language-links [aria-current]')).toHaveText(locale.name);
      await expect(page.locator('.bernstein-install [role="radio"]:visible')).toHaveCount(5);
      await expect(page.locator('.v2-mini-stats .v2-ms-n').first()).toHaveText('55');
      await expect(page.locator('.v2-shots-gallery input[type="radio"]')).toHaveCount(5);
      await expect(page.locator('.v2-blog-pick')).toHaveCount(3);
      await expect(page.locator('.v2-term')).toBeVisible();
      await expect(page.locator('.v2-project-details .v2-fact .v2-row')).toHaveCount(7);
      await expect(page.locator('.v2-fact a[href*="/plugins/org-kit"]')).toHaveCount(1);
      await expect(page.locator('.v2-rail-loop')).toHaveCount(1);
      await expect(page.locator('.v2-radio-details audio')).toHaveAttribute('preload', 'none');
      await expect(page.locator('.v2-radio-details button[aria-pressed]')).toHaveCount(2);
      await expect(page.locator('.v2-email-form')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const layout = await page.evaluate(() => {
        const el = (selector: string) => document.querySelector<HTMLElement>(selector)!;
        const rect = (selector: string) => el(selector).getBoundingClientRect();
        const widths = ['.home-language-links', '.v2-hero', '.v2-hero-lede', '.v2-hero-art img',
          '.bernstein-install', '.v2-hero-ask', '.v2-right-col', '.v2-shots-gallery',
          '.v2-rail-inner', '.v2-blog-pick', '.v2-evidence', '.v2-faq', '.footer-inner']
          .map(selector => Math.round(rect(selector).width));
        const headline = rect('h1');
        const art = rect('.v2-hero-art img');
        const nav = el(innerWidth <= 990 ? '.nav-mobile-strip' : '.nav-links');
        return {
          headerOffset: rect('h1').top - rect('body > header').bottom,
          languageHeight: rect('.home-language-links').height,
          widths, contentWidth: document.documentElement.scrollWidth,
          navOverflow: nav.scrollWidth - nav.clientWidth,
          lines: Math.round(headline.height / parseFloat(getComputedStyle(el('h1')).lineHeight)),
          artBeside: art.left >= headline.right - 1,
          overlaps: rect('.bernstein-install').top < Math.max(headline.bottom, art.bottom) - 1,
        };
      });
      reference ??= layout.widths;
      expect(layout.headerOffset).toBeGreaterThanOrEqual(0);
      if (width > 480) expect(layout.languageHeight).toBeLessThanOrEqual(44);
      expect(layout.contentWidth).toBe(width);
      expect(layout.navOverflow).toBeLessThanOrEqual(1);
      expect(layout.artBeside).toBe(width > 720);
      expect(layout.overlaps).toBe(false);
      if (width >= 1024) expect(layout.lines).toBe(3);
      layout.widths.forEach((value, i) => {
        expect(value).toBeGreaterThan(0);
        expect(Math.abs(reference![i] - value), `${locale.id} block ${i}${JSON.stringify(layout.widths)}`).toBeLessThanOrEqual(2);
      });
    }
  });
}

for (const locale of translated) {
  test(`${locale.lang} retains the radio and opt-in running illustration`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const requests: string[] = [];
    await page.route('https://**/*', route => {
      if (route.request().url().startsWith('https://patefona.com/')) requests.push(route.request().url());
      return route.abort();
    });
    await page.route('**/api/radio-status', route => route.fulfill({ json: { title: 'Studio recording' } }));
    await page.addInitScript(() => {
      // Test source selection, metadata and cleanup without playing a stream.
      HTMLMediaElement.prototype.play = async function () {
        if (this.hasAttribute('src')) sessionStorage.setItem('radio-test', this.src);
      };
      HTMLMediaElement.prototype.pause = function () {
        if (this.hasAttribute('src')) sessionStorage.setItem('radio-test', 'stopped');
      };
    });
    await page.goto(locale.path);
    const radio = page.locator('.v2-radio-details');
    await radio.locator('summary').click();
    await expect(radio.locator('audio')).not.toHaveAttribute('src');
    await radio.getByRole('button', { name: 'Clean' }).click();
    await expect(radio.locator('audio')).not.toHaveAttribute('src');
    expect(requests).toEqual([]);
    await radio.locator('[data-play]').click();
    await expect(radio.locator('audio')).toHaveAttribute('src', /^https:\/\/patefona\.com\/radio-world\.mp3\?/);
    await expect(radio.locator('output')).toHaveText('Studio recording');
    await radio.getByRole('button', { name: 'Valve' }).click();
    await expect(radio.locator('audio')).toHaveAttribute('src', /radio-world-warm\.mp3\?/);
    await radio.locator('[data-play]').click();
    await expect(radio.locator('audio')).not.toHaveAttribute('src');

    const loop = page.locator('.v2-rail-loop');
    await page.locator('#how').scrollIntoViewIfNeeded();
    await expect(loop).toBeVisible();
    await expect(loop).toBeEnabled();
    await expect(loop).toHaveAttribute('aria-pressed', 'false');
    await loop.click();
    await expect(loop).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.v2-rail-run[data-frame]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(loop).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.v2-rail-run[data-frame]')).toHaveCount(0);

    await loop.press('Enter');
    await expect(loop).toHaveAttribute('aria-pressed', 'true');
    await loop.press('Space');
    await expect(loop).toHaveAttribute('aria-pressed', 'false');
    await radio.locator('[data-play]').click();
    await page.locator('.home-language-links [hreflang="en"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    expect(await page.evaluate(() => sessionStorage.getItem('radio-test'))).toBe('stopped');
  });
}
