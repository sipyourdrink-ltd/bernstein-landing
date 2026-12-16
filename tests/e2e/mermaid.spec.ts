import { expect, test } from '@playwright/test';

const labels = [
  /bernstein cloud init\s*npx wrangler deploy/,
  /Orchestrator\s*deterministic tick loop/,
  /RuntimeBridge/,
  /Workers \+ Durable Objects\s*agent lifecycle/,
  /Workflows\s*multi-step, retry/,
  /R2\s*workspace sync/,
  /D1\s*metering/,
];

for (const { width, reducedMotion } of [
  { width: 375, reducedMotion: 'reduce' },
  { width: 1280, reducedMotion: 'no-preference' },
] as const) {
  test(`Cloudflare diagram keeps every node and line break at ${width}px`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion });
    await page.goto('/blog/cloudflare-cloud-execution');

    // A partial XML parse still leaves an SVG with all the edges but one node.
    const chart = page.locator('.mermaid-diagram-canvas > svg');
    await expect(chart).toBeVisible({ timeout: 30_000 });
    const nodes = chart.locator('g.node');
    await expect(nodes).toHaveCount(labels.length);
    for (const label of labels) {
      await expect(nodes.filter({ hasText: label })).toBeVisible();
    }
    await expect(nodes.locator('br')).toHaveCount(6);
    await expect(chart.locator('path.flowchart-link')).toHaveCount(7);
    for (const text of ['Your machine or CI', 'Cloudflare (your account)', 'deploys']) {
      await expect(chart.getByText(text, { exact: true })).toBeVisible();
    }
    await expect(chart.locator('parsererror')).toHaveCount(0);
    // The article can override a label's color, and transitions while
    // measuring the graph can shrink a single line to just 2px on mobile.
    const paragraphs = chart.locator('foreignObject p');
    await expect(paragraphs).toHaveCount(10);
    await expect.poll(() => paragraphs.evaluateAll((elements) =>
      elements.filter((el) =>
        !el.parentElement ||
        getComputedStyle(el).color !== getComputedStyle(el.parentElement).color ||
        el.getBoundingClientRect().height < 12
      ).map((el) => el.textContent)
    )).toEqual([]);

    const canvas = page.locator('.mermaid-diagram-canvas');
    expect(await canvas.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
}
