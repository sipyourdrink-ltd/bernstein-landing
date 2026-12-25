/**
 * The analytics script's before-send hook.
 *
 * Stamped as an inline `<script>` in `app/layout.tsx` before the
 * analytics script tag. It defines `window[UMAMI_BEFORE_SEND]`, which
 * the tracker calls (via its `data-before-send` attribute) before every
 * request it would send. Returning null drops the request.
 *
 *   1. Privacy signals and opt-out. Drops every request when browser
 *      Global Privacy Control (`navigator.globalPrivacyControl === true`)
 *      or Do Not Track (`doNotTrack === "1"`) is active, or when either
 *      `localStorage["umami:disabled"]` or Umami's standard
 *      `localStorage["umami.disabled"]` is `"true"` or `"1"`. Read on
 *      every call so toggling takes effect without a reload.
 *   2. Strip query strings and fragments from page and referrer URLs.
 *      Referrers are limited to fixed known origins; unknown origins are omitted.
 *      Consecutive page views for the same cleaned address are deduplicated.
 *
 * Keep the string short and self-contained - no imports, no comments
 * inside it. Browser global and storage access are wrapped in try/catch
 * (private mode, sandboxed iframe).
 */

export const UMAMI_DISABLED_KEY = 'umami:disabled';

export const UMAMI_STANDARD_DISABLED_KEY = 'umami.disabled';

export const UMAMI_BEFORE_SEND = 'umamiBeforeSend';

function isOptOutValue(v: string | null | undefined): boolean {
  return v === 'true' || v === '1';
}

/**
 * Synchronous client-side opt-out guard called before any `window.umami?.track(...)`
 * invocation so GPC, DNT, and `localStorage` opt-out flags remain enforced even if
 * the external tracker script ignores `data-before-send`. Fails closed (`true`)
 * when browser globals or storage throw (e.g. sandboxed iframe).
 */
export function isAnalyticsOptedOut(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const nav = window.navigator as Navigator & { globalPrivacyControl?: boolean };
    const win = window as Window & { doNotTrack?: string };
    if (nav && (nav.globalPrivacyControl === true || nav.doNotTrack === '1')) {
      return true;
    }
    if (win.doNotTrack === '1') {
      return true;
    }
    if (
      window.localStorage &&
      (isOptOutValue(window.localStorage.getItem(UMAMI_DISABLED_KEY)) ||
        isOptOutValue(window.localStorage.getItem(UMAMI_STANDARD_DISABLED_KEY)))
    ) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

export const OPERATOR_EXCLUDE_INLINE_SCRIPT = `(() => {
  var lastView = null;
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
  window.${UMAMI_BEFORE_SEND} = function (type, payload) {
    try {
      if (
        (window.navigator && (window.navigator.globalPrivacyControl === true || window.navigator.doNotTrack === '1')) ||
        window.doNotTrack === '1'
      ) {
        return null;
      }
      if (
        window.localStorage && (
          optedOut(window.localStorage.getItem('${UMAMI_DISABLED_KEY}')) ||
          optedOut(window.localStorage.getItem('${UMAMI_STANDARD_DISABLED_KEY}'))
        )
      ) {
        return null;
      }
    } catch (_) { return null; }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
    var out = Object.assign({}, payload);
    if (type !== 'event') return null;
    if (out.name) {
      var data = out.data && typeof out.data === 'object' ? out.data : {};
      if (out.name === 'install-snippet-copy') {
        if (['pipx', 'brew', 'uv', 'docker', 'init'].indexOf(data.method) === -1) return null;
        out.data = {method: data.method};
      } else if (out.name === 'ai-referral') {
        if (['claude.ai', 'chatgpt.com', 'perplexity.ai', 'gemini.google.com', 'copilot.microsoft.com', 'meta.ai', 'grok.com', 'x.ai', 'kagi.com', 'phind.com', 'you.com', 'chat.mistral.ai', 'chat.deepseek.com', 'poe.com'].indexOf(data.source) === -1) return null;
        out.data = {source: data.source};
      } else if (out.name === 'outbound-click') {
        var destinations = ['github.com', 'pypi.org', 'docs.bernstein.run', 'yople.org', 'roplu.com', 'claude.com'];
        out.data = {destination: destinations.indexOf(data.destination) === -1 ? 'other' : data.destination};
      } else { return null; }
    }
    if (out.url) out.url = clean(out.url);
    if (out.referrer) out.referrer = cleanRef(out.referrer);
    if (type === 'event' && !out.name) {
      if (out.url === lastView) return null;
      lastView = out.url;
    }
    var tracker = window.document && window.document.querySelector('script[data-before-send="umamiBeforeSend"]');
    var website = tracker && tracker.getAttribute('data-website-id');
    if (!website || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(website)) return null;
    var w = Number(window.screen && window.screen.width);
    var h = Number(window.screen && window.screen.height);
    if (!Number.isInteger(w) || !Number.isInteger(h) || w < 0 || h < 0 || w > 10000 || h > 10000) return null;
    var language = String(window.navigator.language || '').toLowerCase().split('-')[0];
    if (['en', 'ru', 'hi', 'zh', 'he'].indexOf(language) === -1) language = 'other';
    var result = {website: website, hostname: 'bernstein.run', url: out.url || '', referrer: out.referrer || '', title: '', screen: w + 'x' + h, language: language};
    if (out.name) { result.name = out.name; result.data = out.data; }
    return result;
  };
})();`;
