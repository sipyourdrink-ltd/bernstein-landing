import { test, expect, type Page, type Locator } from '@playwright/test';

/**
 * Web UI screenshots on the home page (components/landing/WebUiScreens).
 *
 * At phone, tablet and desktop widths, in light and dark: the shots load
 * the capture for the active colour scheme, the section does not scroll
 * the page sideways, and the viewer opens from every shot, steps through
 * all of them (buttons, arrow keys, swipe on touch), zooms to a pannable
 * view, and on close hands focus back to the shot that opened it.
 *
 * Set WEBUI_SCREENS_OUT=dir to keep a screenshot of the section and of
 * the open viewer for each width and theme (used for PR descriptions).
 */

const VIEWPORTS = [
  { name: 'phone', width: 375, height: 812, touch: true },
  { name: 'tablet', width: 768, height: 1024, touch: true },
  { name: 'desktop', width: 1440, height: 900, touch: false },
] as const;
const THEMES = ['light', 'dark'] as const;
const OUT = process.env.WEBUI_SCREENS_OUT;

async function swipe(page: Page, target: Locator, toLeft: boolean) {
  const box = await target.boundingBox();
  if (!box) throw new Error('no box to swipe on');
  const y = box.y + box.height / 2;
  const from = box.x + box.width * (toLeft ? 0.8 : 0.2);
  const to = box.x + box.width * (toLeft ? 0.2 : 0.8);
  const cdp = await page.context().newCDPSession(page);
  for (let i = 0; i <= 6; i += 1) {
    const x = from + ((to - from) * i) / 6;
    await cdp.send('Input.dispatchTouchEvent', {
      type: i === 0 ? 'touchStart' : 'touchMove',
      touchPoints: [{ x, y }],
    });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

for (const vp of VIEWPORTS) {
  for (const theme of THEMES) {
    test.describe(`web UI screens · ${vp.name} · ${theme}`, () => {
      test.use({
        viewport: { width: vp.width, height: vp.height },
        colorScheme: theme,
        hasTouch: vp.touch,
        isMobile: vp.width < 500,
        reducedMotion: 'reduce',
      });

      test('shots render, and the viewer works', async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(String(e)));
        if (vp.touch) await page.goto('/about');
        await page.goto('/');
        const homeUrl = page.url();

        const section = page.locator('#dashboard');
        await section.scrollIntoViewIfNeeded();
        await expect(section.getByRole('heading', { level: 2 })).toBeVisible();
        await expect(section.getByRole('link', { name: 'demo.bernstein.run' }))
          .toHaveAttribute('href', 'https://demo.bernstein.run/');

        const links = section.locator('a.v2-shot-frame');
        await expect(links).toHaveCount(5);
        const count = await links.count();

        /* Each shot decodes, carries alt text, and follows the theme. */
        for (const img of await section.locator('a.v2-shot-frame img').all()) {
          await img.scrollIntoViewIfNeeded();
          await expect(img).toHaveAttribute('alt', /^.{40,}$/);
          const { ok, src } = await img.evaluate(async (el: HTMLImageElement) => {
            await el.decode();
            return { ok: el.naturalWidth > 0, src: el.currentSrc };
          });
          expect(ok).toBe(true);
          expect(src).toContain(`-${theme}-`);
        }

        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

        if (OUT) {
          await section.scrollIntoViewIfNeeded();
          await page.locator('#webui-screens-heading').evaluate((el) => el.scrollIntoView({ block: 'start' }));
          await page.waitForTimeout(300);
          await page.screenshot({ path: `${OUT}/section-${vp.width}-${theme}.png` });
        }

        const dialog = page.locator('dialog.v2-shots-dialog');
        const stage = dialog.getByRole('region', { name: 'Screenshot' });
        const image = stage.locator('img');
        const title = dialog.locator('#webui-shot-title');
        const close = dialog.getByRole('button', { name: 'Close screenshot' });

        /* Every shot opens its own screen, and close returns focus. */
        const titles: string[] = [];
        for (let i = 0; i < count; i += 1) {
          const link = links.nth(i);
          await expect(link).toHaveAttribute('href', /^\/screens\/webui\/.+-light-2880\.webp$/);
          await link.scrollIntoViewIfNeeded();
          if (vp.touch) await link.tap();
          else await link.click();
          await expect(dialog).toBeVisible();
          await expect(image).toHaveJSProperty('complete', true);
          expect(await image.evaluate((el: HTMLImageElement) => el.currentSrc)).toContain(`-${theme}-2880`);
          titles.push((await title.innerText()).split('\n')[0]);
          for (const control of await dialog.getByRole('button').all()) {
            await expect(control).toBeInViewport({ ratio: 1 });
          }
          await close.click();
          await expect(dialog).toBeHidden();
          await expect(link).toBeFocused();
        }
        expect(new Set(titles).size).toBe(count);

        /* Keyboard: Enter opens, arrows step and wrap, Escape closes. */
        await links.first().focus();
        await page.keyboard.press('Enter');
        await expect(dialog).toBeVisible();
        const first = await title.innerText();
        if (OUT) await page.screenshot({ path: `${OUT}/viewer-${vp.width}-${theme}.png` });
        await page.keyboard.press('ArrowLeft');
        await expect(title).not.toHaveText(first);
        await page.keyboard.press('ArrowRight');
        await expect(title).toHaveText(first);
        await dialog.getByRole('button', { name: 'Next screenshot' }).click();
        await expect(title).not.toHaveText(first);
        await dialog.getByRole('button', { name: 'Previous screenshot' }).click();
        await expect(title).toHaveText(first);

        if (vp.touch) {
          await expect(stage).toHaveCSS('touch-action', 'pan-y pinch-zoom');
          await swipe(page, stage, true);
          await expect(title).not.toHaveText(first);
          await swipe(page, stage, false);
          await expect(title).toHaveText(first);
          await expect(page).toHaveURL(homeUrl);
        }

        /* Zoom enlarges the image and the stage pans. */
        const fitted = (await image.boundingBox())!.width;
        await dialog.getByRole('button', { name: 'Zoom in on screenshot' }).click();
        await expect.poll(async () => (await image.boundingBox())!.width).toBeGreaterThan(fitted + 1);
        const canPan = await stage.evaluate((el) => el.scrollWidth > el.clientWidth + 10);
        expect(canPan).toBe(true);
        if (vp.touch) {
          await swipe(page, stage, true);
        } else {
          await stage.evaluate((el) => el.scrollBy({ left: 200, behavior: 'instant' }));
        }
        await expect.poll(async () => await stage.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
        await expect(title).toHaveText(first);
        if (OUT) await page.screenshot({ path: `${OUT}/viewer-zoom-${vp.width}-${theme}.png` });
        await dialog.getByRole('button', { name: 'Fit screenshot to screen' }).click();

        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(links.first()).toBeFocused();
        expect(errors).toEqual([]);
      });
    });
  }
}
