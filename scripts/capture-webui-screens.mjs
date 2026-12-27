#!/usr/bin/env node
/**
 * Regenerate the home-page screenshots of the Bernstein web UI.
 *
 *   PLAYWRIGHT_CHROMIUM_PATH=/path/to/chrome node scripts/capture-webui-screens.mjs
 *
 * Source: the public read-only demo at https://demo.bernstein.run, whose
 * agents run on Bernstein's mock adapter (no model is called, numbers are
 * synthetic). Override with WEBUI_DEMO_ORIGIN to shoot a local install.
 *
 * Every screen is captured at a fixed 1440x900 CSS viewport with
 * deviceScaleFactor 2, once with prefers-color-scheme light and once dark,
 * then written as WebP at 2880 px (retina / lightbox) and 1440 px wide:
 *
 *   public/screens/webui/<slug>-<theme>-<width>.webp
 *
 * data/webui-screens.json records the demo version, the capture date and
 * each image's pixel size; components/landing/WebUiScreens.tsx reads it
 * for the caption and tests/webui-screens.test.ts checks the files match.
 *
 * The screen list here must match SCREENS in
 * components/landing/webui-screens-data.ts (the test enforces it).
 *
 * Uses @playwright/test (already a devDependency) and sharp (already in
 * the tree via next). Uses the Playwright-managed headless shell
 * (`npx playwright install chromium-headless-shell` once); no
 * PLAYWRIGHT_CHROMIUM_PATH needed.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'public/screens/webui');
const MANIFEST = path.join(ROOT, 'data/webui-screens.json');
const ORIGIN = (process.env.WEBUI_DEMO_ORIGIN || 'https://demo.bernstein.run').replace(/\/$/, '');

const VIEWPORT = { width: 1440, height: 900 };
const SCALE = 2;
const WIDTHS = [2880, 1440];
const THEMES = ['light', 'dark'];

/**
 * slug, path, and the text that must be on screen before the shot.
 * `scrollTo` (optional) is a heading scrolled to the top of the view so
 * the shot shows that part of a long page.
 */
const SCREENS = [
  { slug: 'tasks', path: '/ui/tasks', ready: 'Add idempotency keys' },
  { slug: 'approvals', path: '/ui/approvals', ready: 'Why this needs review' },
  { slug: 'audit', path: '/ui/audit', ready: 'task.created' },
  { slug: 'governance', path: '/ui/governance', ready: 'Actions attributable to a principal', scrollTo: /^governance coverage$/i },
  { slug: 'costs', path: '/ui/costs', ready: 'By adapter' },
];

async function settle(page, screen) {
  await page.getByText(screen.ready, { exact: false }).first().waitFor({ state: 'visible', timeout: 30_000 });
  /* Live panels poll; give the first few ticks time to land. */
  await page.waitForTimeout(2500);
  if (screen.scrollTo) {
    const source = screen.scrollTo.source;
    const flags = screen.scrollTo.flags;
    const found = await page.evaluate(([src, fl]) => {
      const re = new RegExp(src, fl);
      const el = [...document.querySelectorAll('h1,h2,h3,h4,p,div,span')]
        .find((node) => node.children.length === 0 && re.test(node.textContent.trim()));
      if (!el) return false;
      el.scrollIntoView({ block: 'start', behavior: 'instant' });
      return true;
    }, [source, flags]);
    if (!found) throw new Error(`${screen.slug}: heading ${screen.scrollTo} not found`);
    await page.waitForTimeout(400);
  }
  /* Park the pointer outside the app so no hover state is captured. */
  await page.mouse.move(VIEWPORT.width - 2, VIEWPORT.height - 2);
}

async function readDemoVersion(page) {
  /* Sidebar footer reads "GH · v4.0.4 · ee40bc8" and links to the commit. */
  return page.evaluate(() => {
    const a = [...document.querySelectorAll('a[href*="github.com/sipyourdrink-ltd/bernstein/tree/"]')][0];
    if (!a) return null;
    const m = a.textContent.match(/v(\d+\.\d+\.\d+)/);
    const commit = a.getAttribute('href').split('/tree/')[1] || null;
    return { version: m ? m[1] : null, commit };
  });
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
    // Stable Chrome on macOS code-sign-clones its .app per launch and leaks
    // the clone when killed; this flag disables that.
    args: ['--disable-features=MacAppCodeSignClone'],
  });
  const manifest = {
    source: `${ORIGIN}/ui/`,
    capturedAt: new Date().toISOString().slice(0, 10),
    demo: null,
    viewport: { ...VIEWPORT, deviceScaleFactor: SCALE },
    screens: {},
  };
  try {
    for (const theme of THEMES) {
      const context = await browser.newContext({
        viewport: VIEWPORT,
        deviceScaleFactor: SCALE,
        colorScheme: theme,
        reducedMotion: 'reduce',
        locale: 'en-US',
        timezoneId: 'UTC',
      });
      const page = await context.newPage();
      for (const screen of SCREENS) {
        await page.goto(`${ORIGIN}${screen.path}`, { waitUntil: 'load' });
        await settle(page, screen);
        manifest.demo ??= await readDemoVersion(page);
        const png = await page.screenshot({ type: 'png' });
        for (const width of WIDTHS) {
          const file = `${screen.slug}-${theme}-${width}.webp`;
          const info = await sharp(png)
            .resize({ width, withoutEnlargement: true })
            .webp({ quality: 82, effort: 6, smartSubsample: true })
            .toFile(path.join(OUT_DIR, file));
          manifest.screens[screen.slug] ??= {};
          manifest.screens[screen.slug][`${theme}-${width}`] = {
            file: `/screens/webui/${file}`,
            width: info.width,
            height: info.height,
            bytes: info.size,
          };
          console.log(`${file}  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`);
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
  await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`wrote ${path.relative(ROOT, MANIFEST)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
