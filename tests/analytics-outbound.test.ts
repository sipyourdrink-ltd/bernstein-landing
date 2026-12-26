/**
 * The outbound-click event and the analytics opt-out hook.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

import {
  INSTALL_COPY_EVENT,
  installCopyMethod,
} from '../lib/analytics/events.ts';
import { OUTBOUND_CLICK_EVENT, outboundDestination } from '../lib/analytics/outbound.ts';
import {
  OPERATOR_EXCLUDE_INLINE_SCRIPT,
  UMAMI_BEFORE_SEND,
  UMAMI_DISABLED_KEY,
  UMAMI_STANDARD_DISABLED_KEY,
  allowStatistics,
  analyticsLocale,
  isAnalyticsOptedOut,
  isAnalyticsWebsiteId,
  stopStatistics,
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
  location?: string;
  websiteId?: string | null;
}

const websiteId = 'a6707220-5f7f-4efd-96be-f8b48ccc829e';

function browser(env: HookEnv = {}, consent = false) {
  const store = new Map<string, string>();
  if (env.disabled != null) store.set(UMAMI_DISABLED_KEY, env.disabled);
  if (env.standardDisabled != null) store.set(UMAMI_STANDARD_DISABLED_KEY, env.standardDisabled);
  const events = new EventTarget();
  const location = new URL(env.location ?? 'https://bernstein.run/');
  const window: Record<string, unknown> = {
    location,
    document: { getElementById: () => ({
      getAttribute: () => env.websiteId === undefined ? websiteId : env.websiteId,
    }) },
    screen: { width: 1440, height: 900 },
    addEventListener: events.addEventListener.bind(events),
    localStorage: {
      getItem: (key: string) => {
        if (env.storageThrows) throw new Error('SecurityError');
        return store.get(key) ?? null;
      },
    },
    navigator: { language: 'en-US', globalPrivacyControl: env.gpc, doNotTrack: env.navigatorDnt },
    doNotTrack: env.windowDnt,
    bernsteinStatisticsConsent: consent ? { locale: analyticsLocale(location.pathname), diagnostic: false } : undefined,
  };
  vm.runInNewContext(OPERATOR_EXCLUDE_INLINE_SCRIPT, { window, URL });
  function withWindow<T>(run: () => T): T {
    const prev = globalThis.window;
    Object.assign(globalThis, { window });
    try {
      return run();
    } finally {
      if (prev === undefined) delete (globalThis as Record<string, unknown>).window;
      else globalThis.window = prev;
    }
  }
  const hook = window[UMAMI_BEFORE_SEND];
  assert.equal(typeof hook, 'function');
  return { window, location, store, events, withWindow, hook: hook as (type: string, payload: unknown) => unknown };
}

function runOptOut(env: HookEnv | null) {
  return browser(env ?? {}, true).hook;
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

test('explicit Allow is required for both gates, and Stop revokes pending payloads', () => {
  assert.equal(isAnalyticsOptedOut(), true, 'missing window fails closed');
  const current = browser();
  const payload = { url: 'https://bernstein.run/blog' };
  current.withWindow(() => {
    assert.ok(isAnalyticsOptedOut());
    assert.equal(current.hook('event', payload), null);
    assert.ok(allowStatistics('en'));
    assert.equal(isAnalyticsOptedOut(), false);
    const pending = current.hook('event', payload);
    assert.ok(pending);
    stopStatistics('en');
    assert.ok(isAnalyticsOptedOut());
    assert.equal(current.hook('event', payload), null);
    assert.throws(() => JSON.stringify(pending), /permission ended/);

    assert.ok(allowStatistics('en'));
    assert.throws(() => JSON.stringify(pending), /permission ended/);
    assert.ok(current.hook('event', payload), 'a new Allow can measure the current page once');
  });
  const reloaded = browser();
  assert.ok(reloaded.withWindow(isAnalyticsOptedOut));
  assert.equal(reloaded.hook('event', payload), null);
});

test('both gates respect GPC, both DNT sources, both refusal keys, failures and foreign origins', () => {
  const blocked = [
    { gpc: true }, { navigatorDnt: '1' }, { navigatorDnt: 'yes' }, { windowDnt: '1' },
    { disabled: 'true' }, { disabled: '1' }, { standardDisabled: 'true' }, { standardDisabled: '1' },
    { storageThrows: true }, { location: 'https://preview.invalid/' },
  ];
  for (const env of blocked) {
    const current = browser(env, true);
    current.withWindow(() => {
      assert.equal(current.hook('event', { url: '/' }), null);
      assert.ok(isAnalyticsOptedOut());
      assert.equal(allowStatistics('en'), false);
    });
  }

  for (const id of [undefined, '', 'not-a-uuid']) assert.equal(isAnalyticsWebsiteId(id), false);
  assert.ok(isAnalyticsWebsiteId(websiteId));
  for (const id of [null, 'not-a-uuid']) assert.equal(browser({ websiteId: id }, true).hook('event', { url: '/' }), null);
});

test('changing locale and leaving the page revoke consent, including for pending payloads', () => {
  const current = browser();
  const click = { url: '/', name: 'outbound-click', data: { destination: 'github.com' } };
  current.withWindow(() => {
    assert.ok(allowStatistics('en'));
    const pending = current.hook('event', click);
    current.location.pathname = '/ru/privacy';
    assert.ok(pending);
    assert.throws(() => JSON.stringify(pending), /permission ended/);
    assert.ok(isAnalyticsOptedOut());
    current.location.pathname = '/privacy';
    assert.ok(isAnalyticsOptedOut(), 'returning to the old locale cannot revive consent');
    assert.ok(allowStatistics('en'));
    current.events.dispatchEvent(new Event('pagehide'));
    assert.ok(isAnalyticsOptedOut());
    assert.equal(current.hook('event', click), null);
  });
});

test('a refusal observed at transport time revokes the grant and requires a new Allow', () => {
  const current = browser();
  current.withWindow(() => {
    assert.ok(allowStatistics('en'));
    const pending = current.hook('event', { url: '/' });
    assert.ok(pending);
    current.store.set(UMAMI_STANDARD_DISABLED_KEY, '1');
    assert.throws(() => JSON.stringify(pending), /permission ended/);
    current.store.delete(UMAMI_STANDARD_DISABLED_KEY);
    assert.ok(isAnalyticsOptedOut());
    assert.equal(current.hook('event', { url: '/' }), null);
  });
});

test('only the fixed fragment at Allow enables the fixed diagnostic tag', () => {
  const click = { url: '/?demo=private#arbitrary-tag', name: 'outbound-click', data: { destination: 'github.com', tag: 'outside' }, tag: 'forged' };
  const current = browser({ location: 'https://bernstein.run/#arbitrary-tag' });
  current.withWindow(() => {
    assert.ok(allowStatistics('en'));
    current.location.hash = '#syd-analytics-test';
    const ordinary = JSON.parse(JSON.stringify(current.hook('event', click)));
    assert.equal(ordinary.tag, undefined);
    assert.deepEqual(ordinary.data, { destination: 'github.com' });
    stopStatistics('en');
    assert.equal(current.hook('event', click), null);

    assert.ok(allowStatistics('en'));
    current.location.hash = '#arbitrary-tag';
    const diagnostic = JSON.parse(JSON.stringify(current.hook('event', click)));
    assert.equal(diagnostic.tag, 'syd-synthetic');
    assert.equal(diagnostic.url, 'https://bernstein.run/');
    assert.deepEqual(diagnostic.data, { destination: 'github.com' });
    stopStatistics('en');
    assert.ok(allowStatistics('en'));
    assert.equal(JSON.parse(JSON.stringify(current.hook('event', click))).tag, undefined);
  });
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

  const known = hook('event', { url: '/', name: 'install-snippet-copy', data: {method: 'pipx'}, referrer: 'https://www.google.com/private?utm_term=secret#fragment' }) as { referrer: string };
  assert.equal(known.referrer, 'https://google.com/');
  const lookalike = hook('event', { url: '/', name: 'install-snippet-copy', data: {method: 'pipx'}, referrer: 'https://google.com.evil.invalid/path' }) as { referrer: string };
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
      name: 'install-snippet-copy',
      data: { method: 'pipx' },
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
  assert.equal(hook('event', {url: '/', name: 'ai-referral', data: {source: 'claude.ai'}}), null);
  assert.equal(hook('identify', {url: '/', data: {secret: 'private'}}), null);
});

test('invalid envelopes fail closed before sanitization', () => {
  for (const payload of [null, undefined, false, 0, 1, 'synthetic_primitive_marker', [], ['synthetic']]) {
    assert.equal(runOptOut(null)('event', payload), null);
  }
});
