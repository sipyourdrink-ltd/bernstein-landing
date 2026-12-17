import { expect, test, type Locator } from '@playwright/test';

const github = 'https://github.com/sipyourdrink-ltd/bernstein';
const deepWiki = 'https://deepwiki.com/sipyourdrink-ltd/bernstein';
const demo = 'https://demo.bernstein.run/';
const verify = 'https://mcp.bernstein.run/verify';
const docs = 'https://docs.bernstein.run/';

// Attribution varies by surface. Preserve fragments so /#ask and /#how stay distinct.
function destinations(links: Locator) {
  return links.evaluateAll(nodes => nodes.map(node => {
    const url = new URL((node as HTMLAnchorElement).href);
    for (const key of [...url.searchParams.keys()]) {
      if (key.startsWith('utm_')) url.searchParams.delete(key);
    }
    return url.origin === location.origin ? url.pathname + url.search + url.hash : url.href;
  }));
}

test.use({ javaScriptEnabled: false });

for (const width of [320, 609, 768, 769, 929]) {
  test(`homepage keeps focused labels visible at 200% text and ${width}px without scripts`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: width <= 768 ? 'Quick links' : 'Primary', exact: true });
    await page.evaluate(async () => {
      document.documentElement.style.fontSize = '200%';
      // The smallest mobile breakpoint uses a fixed 12px caption token.
      if (innerWidth <= 480) {
        document.documentElement.style.setProperty('--syd-size-caption', '24px');
      }
      await document.fonts.ready;
    });
    const links = nav.getByRole('link');
    await expect(links).toHaveCount(7);
    await expect(links.first()).toHaveCSS('font-size', width <= 480 ? '24px' : '28px');
    await links.first().focus();
    // Measure where the browser actually moves focus, with no manual scrolling.
    for (const [step, index] of [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0].entries()) {
      if (step) await page.keyboard.press(step <= 6 ? 'Tab' : 'Shift+Tab');
      const link = links.nth(index);
      await expect(link).toBeFocused();
      await expect.poll(() => link.evaluate(node => {
        const menu = node.closest('nav')!.getBoundingClientRect();
        const label = document.createRange();
        label.selectNodeContents(node);
        const text = label.getBoundingClientRect();
        return Math.max(menu.left - text.left, text.right - menu.right);
      })).toBeLessThanOrEqual(1);
    }
  });
}

for (const [width, menu] of [[320, 'Quick links'], [609, 'Quick links'], [1280, 'Primary']] as const) {
  test(`the ${menu} menu at ${width}px preserves destinations and current page without scripts`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: menu, exact: true });
    const links = nav.getByRole('link');
    await expect(links).toHaveText(['Demo', 'Install', 'Verify', 'Ecosystem', 'Docs', 'Ask', 'GitHub']);
    expect(await destinations(links)).toEqual([demo, '/cli-quickstart', verify, '/built-with', docs, deepWiki, github]);
    await expect(nav.getByRole('link', { name: 'Ask the docs', exact: true })).toHaveText('Ask');
    const current = nav.locator('[aria-current="page"]');
    await expect(current).toHaveCount(0);
    for (const [name, path] of [['Ecosystem', '/built-with'], ['Install', '/cli-quickstart']]) {
      await nav.getByRole('link', { name, exact: true }).press('Enter');
      await expect(page).toHaveURL(path);
      await expect(current).toHaveText([name]);
      await expect(current).toHaveAttribute('href', path);
      await expect(current).toHaveAccessibleName(name);
      await expect(nav.getByRole('link', { name: 'Docs', exact: true })).toHaveAttribute('href', docs);
      await page.evaluate(() => document.fonts.ready);
      expect(await nav.evaluate(node => node.scrollWidth - node.clientWidth), path).toBeLessThanOrEqual(1);
    }
  });
}

test('footer destinations appear once, including legal, project and maintainer links', async ({ page }) => {
  await page.goto('/built-with');
  const footer = page.getByRole('contentinfo');
  const groups = {
    Start: [demo, '/cli-quickstart', '/#how', '/built-with', 'https://pypi.org/project/bernstein/'],
    'Use & verify': [docs, '/#ask', verify, github + '-addons', '/compare', '/benchmarks', '/cost', deepWiki],
    Community: [
      github, github + '/discussions', '/blog', '/rss.xml', 'https://www.linkedin.com/company/bernstein-run/',
      '/sponsors', 'https://star-history.com/#sipyourdrink-ltd/bernstein',
      github + '/blob/main/CONTRIBUTING.md', 'https://bernstein.run/sponsors',
    ],
    'Legal & contact': [
      '/about', '/.well-known/security.txt', 'https://www.apache.org/licenses/LICENSE-2.0', '/privacy',
      '/terms', '/third-party-notices', 'mailto:forte@bernstein.run', '/404',
    ],
    Ecosystem: ['https://yople.org/', 'https://www.roplu.com/infrastructure/'],
    'Machine-readable files': ['/llms.txt', '/llms-full.txt', '/ai.txt', '/sitemap.xml', '/humans.txt'],
  };
  for (const [name, expected] of Object.entries(groups)) {
    const group = footer.getByRole('navigation', { name, exact: true });
    expect(await destinations(group.getByRole('link')), name).toEqual(expected);
  }
  const all = await destinations(footer.locator('a[href]'));
  expect(new Set(all).size).toBe(all.length);
  const profiles = ['https://alexchernysh.com/', 'https://github.com/chernistry', 'https://x.com/alex_chernysh'];
  expect(all.sort()).toEqual([...Object.values(groups).flat(), ...profiles].sort());
  await expect(footer.getByRole('link', { name: 'Plugins & add-ons' })).toHaveAttribute('href', github + '-addons');
  await expect(footer.getByRole('link', { name: 'Ask the docs' })).toHaveAttribute('href', '/#ask');
  await expect(footer.getByRole('link', { name: 'forte@bernstein.run', exact: true })).toHaveAttribute('href', 'mailto:forte@bernstein.run');
  await expect(footer.getByText(/Made by one person/)).toHaveCount(1);
});

test.describe('footer keyboard reflow', () => {
  test.use({ javaScriptEnabled: true, viewport: { width: 720, height: 450 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });

  test('the floating button leaves each focused profile link clickable', async ({ page }) => {
    await page.route('https://**/*', route => route.abort());
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const profiles = page.locator('body > footer a[rel~="me"]');
    await expect(profiles).toHaveCount(3);
    // Let Tab determine the scroll position. Focusing the footer directly can
    // move the credit away from the fixed button and mask the overlap.
    for (let step = 0; step < 240; step++) {
      await page.keyboard.press('Tab');
      if (await profiles.first().evaluate(link => link === document.activeElement)) break;
    }
    await expect(page.getByRole('button', { name: 'Back to top' })).toBeVisible();
    for (const [index, link] of (await profiles.all()).entries()) {
      if (index) await page.keyboard.press('Tab');
      await expect(link).toBeFocused();
      await expect.poll(() => link.evaluate(node => {
        const text = document.createRange();
        text.selectNodeContents(node);
        const lines = [...text.getClientRects()].filter(rect => rect.width > 1);
        return lines.length > 0 && lines.every(rect => {
          const y = rect.top + rect.height / 2;
          return [rect.left + 1, rect.left + rect.width / 2, rect.right - 1].every(x =>
            document.elementFromPoint(x, y)?.closest('a') === node,
          );
        });
      })).toBe(true);
    }
  });
});
