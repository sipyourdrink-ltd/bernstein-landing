import { expect, test, type Page } from '@playwright/test';
import { introLanguages } from '../../lib/intro-locales';

const enabled = process.env.BERNSTEIN_DEEPWIKI_CLIENT === 'approved';
const endpoint = 'https://mcp.deepwiki.com/mcp';
const repoName = 'sipyourdrink-ltd/bernstein';
const wiki = 'https://deepwiki.com/' + repoName;
const source = wiki + '/1-overview';
const question = 'Where is the receipt stored?';
const second = 'What does a gate do?';
const header = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type,mcp-protocol-version',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// No live providers. Catch a regression to the previous proxy before any
// question can leave the browser, including automatic requests from ?q=.
async function mockProvider(page: Page, baseURL: string, rateLimited = false) {
  const origin = new URL(baseURL).origin;
  const calls: { method: string; params: unknown }[] = [];
  const unexpected: string[] = [];
  await page.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.url() !== endpoint) {
      const data = request.postData() || '';
      const typed = [question, second].some(value => data.includes(value) ||
        [...url.searchParams.values()].some(param => param.includes(value)));
      if (typed || url.pathname.startsWith('/api/ask') || url.hostname === 'mcp.deepwiki.com') {
        unexpected.push(url.pathname);
        return route.abort();
      }
      return url.origin === origin ? route.continue() : route.abort();
    }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: header });
    const headers = await request.allHeaders();
    if (headers.referer || headers.cookie || headers.authorization) unexpected.push('identifying header');
    const { id, method, params } = request.postDataJSON();
    calls.push({ method, params });
    if (method === 'notifications/initialized') return route.fulfill({ status: 202, headers: header });
    if (method === 'tools/call' && rateLimited) return route.fulfill({ status: 429, headers: header });
    const result = method === 'initialize'
      ? { protocolVersion: '2025-06-18', capabilities: { tools: {} } }
      : { content: [{ type: 'text', text: [
          'Answer from the wiki. <img src="https://example.invalid/tracker">',
          'Wiki pages you might want to explore:',
          '[Overview](' + source + ')',
          '[Unrelated](https://example.invalid/)',
        ].join('\n') }] };
    return route.fulfill({
      status: 200, headers: header, contentType: 'text/event-stream',
      body: 'event: message\ndata: ' + JSON.stringify({ jsonrpc: '2.0', id, result }) + '\n\n',
    });
  });
  return { calls, unexpected };
}

for (const locale of introLanguages) {
  test(locale.lang + ' docs panel never forwards a URL question or conversation history', async ({ page, baseURL }) => {
    const { calls, unexpected } = await mockProvider(page, baseURL!);
    await page.goto(locale.path + '?q=legacy-question#ask');
    const panel = page.locator('.v2-hero-ask');
    await expect(page.locator('#ask')).toBeVisible();
    await expect(panel.locator('a[href^="https://docs.bernstein.run/"]')).toHaveCount(3);
    const summary = panel.locator('details summary');
    await summary.press('Enter');
    await expect(panel.locator('a[href="' + wiki + '"]')).toBeVisible();
    expect(calls).toEqual([]);
    expect(unexpected).toEqual([]);
    if (!enabled) {
      await expect(panel.locator('form, textarea')).toHaveCount(0);
      return;
    }

    await expect(summary).toHaveText(/AI|ИИ/);
    const input = panel.locator('#deepwiki-question');
    const send = panel.locator('form button[type=submit]');
    await expect(input).toHaveValue('');
    const confirmation = panel.getByRole('checkbox');
    await expect(confirmation).not.toBeChecked();
    await expect(confirmation).toHaveAccessibleName(/18/);
    await input.fill(question);
    await send.click();
    await expect(confirmation).toBeFocused();
    expect(calls).toEqual([]);
    await confirmation.check();
    for (const [index, text] of [question, second].entries()) {
      await input.fill(text);
      await send.focus();
      expect(calls).toHaveLength(index * 3);
      await send.click();
      await expect.poll(() => calls.length).toBe((index + 1) * 3);
      await expect(panel.locator('[data-answer]')).toContainText('Answer from the wiki.');
      await expect(panel.locator('[data-answer] img')).toHaveCount(0);
      await expect(panel.locator('[data-sources] a')).toHaveCount(1);
      await expect(panel.locator('[data-sources] a')).toHaveAttribute('href', source);
      expect(calls.slice(index * 3).map(call => call.method)).toEqual([
        'initialize', 'notifications/initialized', 'tools/call',
      ]);
      expect(calls[index * 3 + 2].params).toEqual({
        name: 'ask_wiki_question', arguments: { repoName, question: text },
      });
      expect(new URL(page.url()).searchParams.get('q')).toBe('legacy-question');
      expect(await page.evaluate(value => [localStorage, sessionStorage].some(storage =>
        JSON.stringify(storage).includes(value)), text)).toBe(false);
      expect(unexpected).toEqual([]);
    }
  });
}

if (enabled) {
  test('a rate limit leaves docs available without fallback or automatic retry', async ({ page, baseURL }) => {
    const { calls, unexpected } = await mockProvider(page, baseURL!, true);
    await page.goto('/#ask');
    const panel = page.locator('.v2-hero-ask');
    await panel.locator('details summary').press('Enter');
    await panel.getByRole('checkbox').check();
    await panel.locator('#deepwiki-question').fill(question);
    await panel.locator('form button[type=submit]').click();
    await expect.poll(() => calls.length).toBe(3);
    await expect(panel.locator('button[data-cancel]')).toBeHidden();
    await expect(panel.getByRole('status')).toHaveText(/\S/);
    await expect(panel.locator('a[href="' + wiki + '"]')).toBeVisible();
    expect(calls.map(call => call.method)).toEqual(['initialize', 'notifications/initialized', 'tools/call']);
    expect(unexpected).toEqual([]);
  });

  test('cancelling an in-flight question keeps the draft and ignores late responses', async ({ page, baseURL }) => {
    const { calls, unexpected } = await mockProvider(page, baseURL!);
    let resume!: () => void;
    const stopped = new Promise<void>(resolve => { resume = resolve; });
    let pending = false;
    await page.route(endpoint, async route => {
      if (route.request().method() === 'POST' && route.request().postDataJSON().method === 'tools/call') {
        pending = true;
        await stopped;
        return route.abort();
      }
      return route.fallback();
    });
    await page.goto('/#ask');
    const panel = page.locator('.v2-hero-ask');
    await panel.locator('summary').click();
    await panel.getByRole('checkbox').check();
    const input = panel.locator('textarea');
    await input.fill(question);
    await panel.locator('button[type=submit]').click();
    try {
      await expect.poll(() => pending).toBeTruthy();
      await panel.locator('[data-cancel]').click();
    } finally { resume(); }
    await expect(input).toHaveValue(question);
    await expect(input).toBeEditable();
    await expect(panel.locator('[data-answer]')).toBeEmpty();
    await expect(panel.locator('[role=status]')).toContainText('stopped waiting');
    expect(calls).toHaveLength(2);
    expect(unexpected).toEqual([]);
  });
}
