/**
 * The outbound-click event and the analytics opt-out hook.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

import {
  AI_REFERRAL_EVENT,
  AI_REFERRER_HOSTS,
  INSTALL_COPY_EVENT,
  aiReferralSource,
  installCopyMethod,
} from '../lib/analytics/events.ts';
import { OUTBOUND_CLICK_EVENT, outboundDestination } from '../lib/analytics/outbound.ts';
import {
  OPERATOR_EXCLUDE_INLINE_SCRIPT,
  UMAMI_BEFORE_SEND,
  UMAMI_DISABLED_KEY,
  UMAMI_STANDARD_DISABLED_KEY,
  isAnalyticsOptedOut,
} from '../lib/analytics/disable.ts';

test('the event name is outbound-click', () => {
  assert.equal(OUTBOUND_CLICK_EVENT, 'outbound-click');
});

test('the install copy event matches the Umami goal name and maps only known slots', () => {
  assert.equal(INSTALL_COPY_EVENT, 'install-snippet-copy');

  const tabButton = (tabId: string) => ({
    getAttribute: (name: string) => (name === 'class' ? 'v2-install-copy' : null),
    closest: (selector: string) =>
      selector === '[id^="install-body-"]' ? { id: `install-body-${tabId}` } : null,
  });

  assert.equal(installCopyMethod(tabButton('pipx')), 'pipx');
  assert.equal(installCopyMethod(tabButton('brew')), 'brew');
  assert.equal(installCopyMethod(tabButton('uv')), 'uv');
  assert.equal(installCopyMethod(tabButton('docker')), 'docker');
  assert.equal(installCopyMethod(tabButton('forged')), null);

  const initButton = {
    getAttribute: (name: string) => (name === 'class' ? 'v2-install-copy' : null),
    closest: (selector: string) =>
      selector === '[aria-label="post-install init command"]' ? {} : null,
  };
  assert.equal(installCopyMethod(initButton), 'init');

  const docsBotCtaButton = {
    getAttribute: (name: string) =>
      name === 'class' ? 'docs-bot-cta-strip-item docs-bot-cta-strip-install' : null,
    closest: () => null,
  };
  assert.equal(installCopyMethod(docsBotCtaButton), 'pipx');

  const unrelatedButton = {
    getAttribute: (name: string) => (name === 'class' ? 'docs-bot-copy-md' : null),
    closest: () => null,
  };
  assert.equal(installCopyMethod(unrelatedButton), null);
});

test('aiReferralSource matches only the 14 closed-enum AI assistant hosts from referrer or utm_source', () => {
  assert.equal(AI_REFERRAL_EVENT, 'ai-referral');
  assert.deepEqual(AI_REFERRER_HOSTS, [
    'claude.ai',
    'chatgpt.com',
    'perplexity.ai',
    'gemini.google.com',
    'copilot.microsoft.com',
    'meta.ai',
    'grok.com',
    'x.ai',
    'kagi.com',
    'phind.com',
    'you.com',
    'chat.mistral.ai',
    'chat.deepseek.com',
    'poe.com',
  ]);

  for (const host of AI_REFERRER_HOSTS) {
    assert.equal(aiReferralSource(`https://${host}/c/123?q=secret#msg`, ''), host);
    assert.equal(aiReferralSource('', `?utm_source=${host}&utm_medium=referral`), host);
  }
  assert.equal(aiReferralSource('https://www.perplexity.ai/search/abc', ''), 'perplexity.ai');
  assert.equal(aiReferralSource('', '?utm_source=WWW.CLAUDE.AI'), 'claude.ai');

  /* Non-AI referrers, scheme-less strings, and non-AI utm_source values return null */
  for (const [ref, search] of [
    ['', ''],
    ['https://www.google.com/search?q=bernstein', ''],
    ['https://github.com/sipyourdrink-ltd/bernstein', ''],
    ['https://bernstein.run/blog', ''],
    ['claude.ai/chat/123', ''],
    ['javascript:alert(1)', ''],
    ['', '?utm_source=hn&utm_medium=referral'],
    ['', '?utm_source=getbernstein&utm_medium=email'],
  ] as const) {
    assert.equal(aiReferralSource(ref, search), null, `expected null for ref=${ref} search=${search}`);
  }
});

test('a link to another host records the bare host name only', () => {
  assert.equal(
    outboundDestination('https://www.github.com/sipyourdrink-ltd/bernstein?utm_source=x#readme', 'bernstein.run'),
    'github.com',
  );
  assert.equal(outboundDestination('https://docs.bernstein.run/cli', 'bernstein.run'), 'docs.bernstein.run');
});

test('same-host, relative and non-http links record nothing', () => {
  assert.equal(outboundDestination('/blog', 'bernstein.run'), null);
  assert.equal(outboundDestination('#ask', 'bernstein.run'), null);
  assert.equal(outboundDestination('https://www.bernstein.run/privacy', 'bernstein.run'), null);
  assert.equal(outboundDestination('mailto:forte@bernstein.run', 'bernstein.run'), null);
  assert.equal(outboundDestination('javascript:void(0)', 'bernstein.run'), null);
});

interface HookEnv {
  disabled?: string | null;
  standardDisabled?: string | null;
  gpc?: boolean;
  navigatorDnt?: string | null;
  windowDnt?: string | null;
  storageThrows?: boolean;
}

function runOptOut(flagOrEnv: string | null | HookEnv): (type: string, payload: unknown) => unknown {
  const env: HookEnv =
    typeof flagOrEnv === 'object' && flagOrEnv !== null
      ? flagOrEnv
      : { disabled: flagOrEnv };
  const store = new Map<string, string>();
  if (env.disabled != null) store.set(UMAMI_DISABLED_KEY, env.disabled);
  if (env.standardDisabled != null) store.set(UMAMI_STANDARD_DISABLED_KEY, env.standardDisabled);
  const window: Record<string, unknown> = {
    screen: { width: 1440, height: 900 },
    document: { querySelector: () => ({ getAttribute: () => 'a6707220-5f7f-4efd-96be-f8b48ccc829e' }) },
    localStorage: env.storageThrows
      ? {
          getItem: () => {
            throw new Error('SecurityError');
          },
        }
      : { getItem: (k: string) => store.get(k) ?? null },
    navigator: {
      language: 'en-US',
      ...(env.gpc !== undefined ? { globalPrivacyControl: env.gpc } : {}),
      ...(env.navigatorDnt != null ? { doNotTrack: env.navigatorDnt } : {}),
    },
    ...(env.windowDnt != null ? { doNotTrack: env.windowDnt } : {}),
  };
  window.location = { href: 'https://bernstein.run/' };
  vm.runInNewContext(OPERATOR_EXCLUDE_INLINE_SCRIPT, { window, URL });
  const hook = window[UMAMI_BEFORE_SEND];
  assert.equal(typeof hook, 'function');
  return hook as (type: string, payload: unknown) => unknown;
}

test('with any opt-out key, browser privacy signal, or storage read error the hook drops every request', () => {
  for (const env of [
    { disabled: 'true' },
    { disabled: '1' },
    { standardDisabled: 'true' },
    { standardDisabled: '1' },
    { gpc: true },
    { gpc: true, storageThrows: true },
    { storageThrows: true },
    { navigatorDnt: '1' },
    { windowDnt: '1' },
  ] satisfies HookEnv[]) {
    const hook = runOptOut(env);
    assert.equal(hook('event', { url: '/' }), null);
    assert.equal(hook('event', { name: 'outbound-click' }), null);
    assert.equal(hook('event', { name: 'install-snippet-copy' }), null);
  }
});

test('isAnalyticsOptedOut guards direct umami.track calls across GPC, DNT, localStorage flags, and storage errors', () => {
  const prevWindow = (globalThis as Record<string, unknown>).window;
  try {
    delete (globalThis as Record<string, unknown>).window;
    assert.equal(isAnalyticsOptedOut(), true, 'SSR / missing window fails closed');

    const withEnv = (w: Record<string, unknown>) => {
      (globalThis as Record<string, unknown>).window = w;
      return isAnalyticsOptedOut();
    };

    assert.equal(
      withEnv({ navigator: {}, localStorage: { getItem: () => null } }),
      false,
    );
    assert.equal(
      withEnv({ navigator: { globalPrivacyControl: true }, localStorage: { getItem: () => null } }),
      true,
    );
    assert.equal(
      withEnv({ navigator: { doNotTrack: '1' }, localStorage: { getItem: () => null } }),
      true,
    );
    assert.equal(
      withEnv({ doNotTrack: '1', navigator: {}, localStorage: { getItem: () => null } }),
      true,
    );
    assert.equal(
      withEnv({
        navigator: {},
        localStorage: { getItem: (k: string) => (k === UMAMI_DISABLED_KEY ? 'true' : null) },
      }),
      true,
    );
    assert.equal(
      withEnv({
        navigator: {},
        localStorage: { getItem: (k: string) => (k === UMAMI_STANDARD_DISABLED_KEY ? '1' : null) },
      }),
      true,
    );
    assert.equal(
      withEnv({
        navigator: {},
        localStorage: {
          getItem: () => {
            throw new Error('SecurityError');
          },
        },
      }),
      true,
    );
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
  }
});

test('without opt-out flags or privacy signals the hook passes page views and events through', () => {
  const view = { url: 'https://bernstein.run/blog', referrer: '' };
  assert.deepEqual(JSON.parse(JSON.stringify(runOptOut(null)('event', view))), {...view, website: 'a6707220-5f7f-4efd-96be-f8b48ccc829e', hostname: 'bernstein.run', title: '', screen: '1440x900', language: 'en'});
  const click = {
    url: 'https://bernstein.run/',
    name: 'outbound-click',
    data: { destination: 'github.com' },
  };
  assert.deepEqual(
    JSON.parse(JSON.stringify(
      runOptOut({ disabled: 'false', standardDisabled: '0', gpc: false, navigatorDnt: '0' })(
        'event',
        click,
      ),
    )),
    {...click, website: 'a6707220-5f7f-4efd-96be-f8b48ccc829e', hostname: 'bernstein.run', referrer: '', title: '', screen: '1440x900', language: 'en'},
  );
});

test('strips all query parameters and URL fragments and coarsens referrers', () => {
  const hook = runOptOut(null);
  const first = hook('event', { url: 'https://bernstein.run/', referrer: '' }) as { url: string };
  assert.equal(first.url, 'https://bernstein.run/');
  /* Stripped query params and hash jumps collapse to the same cleaned URL,
     so duplicate page views are dropped. */
  assert.equal(hook('event', { url: 'https://bernstein.run/?q=how+do+i', referrer: 'https://bernstein.run/' }), null);
  assert.equal(hook('event', { url: 'https://bernstein.run/?q=how+do+i+install&ask=1' }), null);
  assert.equal(hook('event', { url: 'https://bernstein.run/#ask' }), null);
  assert.equal(hook('event', { url: 'https://bernstein.run/?email=user%40example.com&token=sec&fbclid=123#how' }), null);

  const next = hook('event', {
    url: 'https://bernstein.run/blog?ask=secret&email=a%40b.co&gclid=99&utm_source=hn&utm_medium=referral&utm_campaign=launch&utm_content=top&utm_term=agents#section-2',
    referrer: 'https://bernstein.run/?q=how+do+i+install&recipient=deadbeef#ask',
  }) as { url: string; referrer: string };
  assert.equal(
    next.url,
    'https://bernstein.run/blog',
  );
  assert.equal(next.referrer, '');

  const known = hook('event', { url: '/', name: 'ai-referral', data: {source: 'claude.ai'}, referrer: 'https://www.google.com/private?utm_term=secret#fragment' }) as { referrer: string };
  assert.equal(known.referrer, 'https://google.com/');
  const lookalike = hook('event', { url: '/', name: 'ai-referral', data: {source: 'claude.ai'}, referrer: 'https://google.com.evil.invalid/path' }) as { referrer: string };
  assert.equal(lookalike.referrer, '');

  const privatePath = hook('event', {url: 'https://bernstein.run/unknown-private-path?token=secret', name: 'outbound-click'}) as {url: string};
  assert.equal(privatePath.url, 'https://bernstein.run/other');
  const click = hook('event', {
    url: 'https://bernstein.run/?q=x&token=secret#ask',
    name: 'outbound-click',
    data: { destination: 'github.com' },
  }) as { url: string };
  assert.equal(click.url, 'https://bernstein.run/');

  /* Scheme-less, relative, non-http, or malformed referrers resolve to '' rather than bernstein.run */
  for (const badRef of ['claude.ai/chat', '/blog?q=secret', 'javascript:alert(1)', 'https://[::1']) {
    const cleaned = hook('event', {
      url: 'https://bernstein.run/',
      referrer: badRef,
      name: 'ai-referral',
      data: { source: 'claude.ai' },
    }) as { referrer: string };
    assert.equal(cleaned.referrer, '', `expected empty referrer for "${badRef}"`);
  }
});

test('custom payloads use only fixed event names and bounded properties', () => {
  const hook = runOptOut(null);
  const clean = hook('event', {url: '/', title: 'private', name: 'outbound-click', data: {destination: 'private.example', extra: 'secret'}, extra: 'secret', screen: 'secret', language: 'secret', website: 'secret'}) as Record<string, unknown>;
  assert.equal(clean.title, '');
  assert.equal(clean.screen, '1440x900');
  assert.equal(clean.language, 'en');
  assert.equal(clean.website, 'a6707220-5f7f-4efd-96be-f8b48ccc829e');
  assert.equal(JSON.stringify(clean.data), JSON.stringify({destination: 'other'}));
  assert.equal('extra' in clean, false);
  assert.equal(hook('event', {url: '/', name: 'unknown', data: {value: 'secret'}}), null);
  assert.equal(hook('event', {url: '/', name: 'install-snippet-copy', data: {method: 'secret'}}), null);
  assert.equal(hook('event', {url: '/', name: 'ai-referral', data: {source: 'secret'}}), null);
  assert.equal(hook('identify', {url: '/', data: {secret: 'private'}}), null);
});

test('invalid envelopes fail closed before sanitization', () => {
  for (const payload of [null, undefined, false, 0, 1, 'synthetic_primitive_marker', [], ['synthetic']]) {
    assert.equal(runOptOut(null)('event', payload), null);
  }
});
