export const UMAMI_DISABLED_KEY = 'umami:disabled';
export const UMAMI_STANDARD_DISABLED_KEY = 'umami.disabled';
export const UMAMI_BEFORE_SEND = 'umamiBeforeSend';
export const UMAMI_TRACKER_ID = 'bernstein-statistics-tracker';

const ANALYTICS_CONSENT = 'bernsteinStatisticsConsent';
const DIAGNOSTIC_FRAGMENT = '#syd-analytics-test';
const DIAGNOSTIC_TAG = 'syd-synthetic';
const LOCALE_PREFIX = '^/(ru|hi|zh-hans)(?:/|$)';
const localePrefix = new RegExp(LOCALE_PREFIX);

type AnalyticsLocale = 'en' | 'ru' | 'hi' | 'zh-hans';
type AnalyticsWindow = Window & {
  [ANALYTICS_CONSENT]?: { locale: AnalyticsLocale; diagnostic: boolean };
  [UMAMI_BEFORE_SEND]?: unknown;
  doNotTrack?: string | number;
};

export function analyticsLocale(pathname: string): AnalyticsLocale {
  return (localePrefix.exec(pathname)?.[1] ?? 'en') as AnalyticsLocale;
}

export function isAnalyticsWebsiteId(value: string | undefined): value is string {
  return !!value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function isOptOutValue(value: string | null): boolean {
  return value === 'true' || value === '1';
}

function isDnt(value: string | number | null | undefined): boolean {
  return value === '1' || value === 'yes' || value === 1;
}

function canAllowStatistics(win: AnalyticsWindow): boolean {
  try {
    const nav = win.navigator as Navigator & { globalPrivacyControl?: boolean };
    return win.location.origin === 'https://bernstein.run'
      && typeof win[UMAMI_BEFORE_SEND] === 'function'
      && nav.globalPrivacyControl !== true
      && !isDnt(nav.doNotTrack)
      && !isDnt(win.doNotTrack)
      && !isOptOutValue(window.localStorage.getItem(UMAMI_DISABLED_KEY))
      && !isOptOutValue(window.localStorage.getItem(UMAMI_STANDARD_DISABLED_KEY));
  } catch {
    return false;
  }
}

export function allowStatistics(locale: AnalyticsLocale): boolean {
  const win: AnalyticsWindow = window;
  if (locale !== analyticsLocale(win.location.pathname) || !canAllowStatistics(win)) return false;
  win[ANALYTICS_CONSENT] = { locale, diagnostic: win.location.hash === DIAGNOSTIC_FRAGMENT };
  return true;
}

export function stopStatistics(locale: AnalyticsLocale): void {
  const win: AnalyticsWindow = window;
  if (win[ANALYTICS_CONSENT]?.locale === locale) win[ANALYTICS_CONSENT] = undefined;
}

/** Fail closed before any direct call into the tracker. */
export function isAnalyticsOptedOut(): boolean {
  if (typeof window === 'undefined') return true;
  const win: AnalyticsWindow = window;
  const consent = win[ANALYTICS_CONSENT];
  if (!consent) return true;
  if (consent.locale === analyticsLocale(win.location.pathname) && canAllowStatistics(win)) return false;
  win[ANALYTICS_CONSENT] = undefined;
  return true;
}

// Umami calls the hook before awaiting its result. Recheck at JSON serialization,
// after that async boundary and immediately before dispatch. Pagehide clears the
// permission even when the browser keeps this document in its back/forward cache.
export const OPERATOR_EXCLUDE_INLINE_SCRIPT = `(() => {
  var lastView = null;
  var lastConsent;
  var localePrefix = new RegExp('${LOCALE_PREFIX}');
  window.addEventListener('pagehide', function () {
    window.${ANALYTICS_CONSENT} = undefined;
  }, true);
  function optedOut(v) {
    return v === 'true' || v === '1';
  }
  function clean(u) {
    try {
      var x = new URL(u, window.location.href);
      if (x.origin !== 'https://bernstein.run') return '';
      var p = x.pathname;
      if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
      if (p.indexOf('/blog/') === 0) p = '/blog';
      if (p.indexOf('/q/') === 0) p = '/q';
      var paths = ['/', '/ru', '/zh-hans', '/hi', '/blog', '/q', '/built-with', '/cli-quickstart', '/404', '/sponsors', '/third-party-notices', '/docs/cli', '/about', '/spec/agent-failure-taxonomy/v0.1', '/terms', '/cost', '/privacy', '/tools/agent-md-bench', '/spec-driven'];
      if (paths.indexOf(p) === -1) p = '/other';
      return 'https://bernstein.run' + p;
    } catch (_) { return ''; }
  }
  function cleanRef(r) {
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(r)) return '';
    try {
      var x = new URL(r);
      if (x.protocol !== 'https:') return '';
      var known = {
        'google.com': 'https://google.com/', 'www.google.com': 'https://google.com/',
        'github.com': 'https://github.com/', 'chatgpt.com': 'https://chatgpt.com/',
        'claude.ai': 'https://claude.ai/'
      };
      return Object.prototype.hasOwnProperty.call(known, x.hostname) ? known[x.hostname] : '';
    } catch (_) { return ''; }
  }
  function canSend(consent) {
    if (!consent || consent !== window.${ANALYTICS_CONSENT}) return false;
    try {
      var locale = (localePrefix.exec(window.location.pathname) || [])[1] || 'en';
      if (
        consent.locale === locale &&
        window.location.origin === 'https://bernstein.run' &&
        window.navigator.globalPrivacyControl !== true &&
        !isDnt(window.navigator.doNotTrack) &&
        !isDnt(window.doNotTrack) &&
        !optedOut(window.localStorage.getItem('${UMAMI_DISABLED_KEY}')) &&
        !optedOut(window.localStorage.getItem('${UMAMI_STANDARD_DISABLED_KEY}'))
      ) return true;
    } catch (_) { /* Browser storage and privacy settings can be unavailable. */ }
    window.${ANALYTICS_CONSENT} = undefined;
    return false;
  }
  function isDnt(v) {
    return v === '1' || v === 'yes' || v === 1;
  }
  window.${UMAMI_BEFORE_SEND} = function (type, payload) {
    var consent = window.${ANALYTICS_CONSENT};
    if (!canSend(consent)) return null;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
    var out = Object.assign({}, payload);
    if (type !== 'event') return null;
    if (out.name) {
      var data = out.data && typeof out.data === 'object' ? out.data : {};
      if (out.name === 'install-snippet-copy') {
        if (['pipx', 'brew', 'uv', 'docker', 'init'].indexOf(data.method) === -1) return null;
        out.data = {method: data.method};
      } else if (out.name === 'outbound-click') {
        var destinations = ['github.com', 'pypi.org', 'docs.bernstein.run', 'yople.org', 'roplu.com', 'claude.com'];
        out.data = {destination: destinations.indexOf(data.destination) === -1 ? 'other' : data.destination};
      } else { return null; }
    }
    if (out.url) out.url = clean(out.url);
    if (out.referrer) out.referrer = cleanRef(out.referrer);
    if (type === 'event' && !out.name) {
      if (consent === lastConsent && out.url === lastView) return null;
      lastView = out.url;
      lastConsent = consent;
    }
    var tracker = window.document && window.document.getElementById('${UMAMI_TRACKER_ID}');
    var website = tracker && tracker.getAttribute('data-website-id');
    if (!website || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(website)) return null;
    var w = Number(window.screen && window.screen.width);
    var h = Number(window.screen && window.screen.height);
    if (!Number.isInteger(w) || !Number.isInteger(h) || w < 0 || h < 0 || w > 10000 || h > 10000) return null;
    var language = String(window.navigator.language || '').toLowerCase().split('-')[0];
    if (['en', 'ru', 'hi', 'zh', 'he'].indexOf(language) === -1) language = 'other';
    var result = {website: website, hostname: 'bernstein.run', url: out.url || '', referrer: out.referrer || '', title: '', screen: w + 'x' + h, language: language};
    if (out.name) { result.name = out.name; result.data = out.data; }
    if (consent.diagnostic === true) result.tag = '${DIAGNOSTIC_TAG}';
    Object.defineProperty(result, 'toJSON', {value: function () {
      if (!canSend(consent)) throw new Error('Statistics permission ended');
      return result;
    }});
    return result;
  };
})();`;
