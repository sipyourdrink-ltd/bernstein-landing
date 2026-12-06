import { publishedRedirects, publishedSchemaHeaders } from './lib/published-urls.mjs';
import { preserveElkjsNotices } from './scripts/preserve-elkjs-notices.mjs';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  compiler: {
    runAfterProductionCompile: preserveElkjsNotices,
  },
  env: {
    /* Inlined at build time. Toggling requires a redeploy — that's
       intentional. The `disabled` value falls back to the BM25 panel. */
    NEXT_PUBLIC_DOCS_BOT: process.env.NEXT_PUBLIC_DOCS_BOT ?? 'enabled',
  },
  async redirects() {
    return [
      {
        /* /docs and /docs/* redirect to readthedocs EXCEPT /docs/cli/*
           which is the locally-rendered CLI glossary generated catalogue pages
           . The negative-lookahead `has` constraint
           keeps the redirect scoped. */
        source: '/docs',
        destination: 'https://docs.bernstein.run/',
        permanent: true,
      },
      {
        /* /docs/_internal/* is also carved out: that tree is maintainer
           working notes, not published docs — the docs host excludes it
           from its build, so forwarding would land on a 404 anyway.
           Middleware answers these paths with 410 so anything already
           indexed drops out (config redirects run before middleware;
           without this carve-out the 308 would win). */
        source: '/docs/:path((?!cli$|cli/|_internal$|_internal/).*)',
        destination: 'https://docs.bernstein.run/en/latest/:path/',
        permanent: true,
      },
      /* `/sponsor` is a common spelling of the live route `/sponsors`.
         Permanent (308) so Next preserves the method, query string and fragment. */
      {
        source: '/sponsor',
        destination: '/sponsors',
        permanent: true,
      },
      /* /ask was a second question box on its own page, above a BM25
         blog search and the full FAQ text. One box on the homepage
         answers the same questions; the FAQ entries keep their own
         /q/<slug> pages. Permanent so `?q=` reaches the homepage box. */
      {
        source: '/ask',
        destination: '/#ask',
        permanent: true,
      },
      /* /blog/v2-0-0-release is a removed changelog-mirror stub.
         Redirect its URL to the canonical release post so existing
         links and cached feed entries reach the surviving content. */
      {
        source: '/blog/v2-0-0-release',
        destination: '/blog/v2-0-release',
        permanent: true,
      },
      {
        source: '/.well-known/agent.json',
        destination: '/.well-known/agent-card.json',
        permanent: true,
      },
      {
        source: '/v1/models',
        destination: '/mcp-server.json',
        permanent: false,
      },
      /* /login, /register and /contact do not exist here but are
         requested. There are no accounts here, so sign-in and sign-up
         intent goes to the install page, and contact goes to /about,
         which carries the mailto. Temporary (307) because they are
         guesses at intent, not canonical moves. */
      { source: '/login', destination: '/cli-quickstart', permanent: false },
      { source: '/register', destination: '/cli-quickstart', permanent: false },
      { source: '/contact', destination: '/about', permanent: false },
      /* /blog/orchestrator-vs-desktop-ade no longer exists and still
         has inbound links. The closest surviving post on the same
         topic takes the link. */
      {
        source: '/blog/orchestrator-vs-desktop-ade',
        destination: '/blog/orchestrate-the-orchestrators',
        permanent: true,
      },
      /* Route the alternative /pricing path to the cost page. */
      {
        source: '/pricing',
        destination: '/cost',
        statusCode: 301,
      },
      /* Every identifier the bernstein package publishes that is defined
         by a docs section rather than served as a file. See
         lib/published-urls.mjs. */
      ...publishedRedirects(),
    ];
  },
  async headers() {
    /* CSP violation sink. Until now the policy declared source lists
       but named no reporting endpoint, so every block — including a
       regression in a source list — was dropped on the floor.
       `report-uri` is the legacy directive and the only one Firefox
       and Safari implement; `report-to` is the Reporting-API path
       Chrome takes, and it resolves its group name from the
       `Reporting-Endpoints` response header below. Shipping both means
       every browser that reports at all has somewhere to report to.
       The collector is `app/api/csp-report/route.ts`. */
    const cspReportPath = '/api/csp-report';
    const cspReportOrigin = process.env.BERNSTEIN_PUBLIC_ORIGIN ?? 'https://bernstein.run';
    /* `Reporting-Endpoints` is a structured-field header keyed by group
       name; the URL is absolute because the spec's relative-URL
       resolution is not implemented consistently. This header is
       distinct from the `Report-To` header Cloudflare stamps for NEL,
       so the two do not collide. */
    const reportingEndpoints = `csp-endpoint="${cspReportOrigin}${cspReportPath}"`;

    /* Shared TTL for the static discovery surfaces (manifest, agent
       cards, openapi.yaml). One hour shared cache, one day of
       stale-while-revalidate. See the matchers near the bottom. */
    const DISCOVERY_CACHE_CONTROL =
      'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400';

    /* An Accept header that names markdown at all. Next anchors the
       `value` regex of a has/missing matcher, so the wildcards are
       required to match the rest of a real Accept header around the
       token. Deliberately looser than the q-value comparison in
       lib/markdown-negotiation.ts - see the matchers for `/` and
       `/blog/:slug` near the bottom for why the looseness is safe. */
    const MARKDOWN_ACCEPT = '.*[Tt][Ee][Xx][Tt]/([Xx]-)?[Mm][Aa][Rr][Kk][Dd][Oo][Ww][Nn].*';

    /* What a markdown-negotiated request gets instead of the page's
       edge TTL. `no-store` keeps a negotiated body out of every shared
       cache; `Vary: Accept` is for the caches that do honour it. */
    const NEGOTIATED_MARKDOWN_HEADERS = [
      { key: 'Cache-Control', value: 'no-store' },
      { key: 'Vary', value: 'Accept' },
    ];

    /* Page-level security headers — applied to every non-API surface.
       Crawler hints (X-Robots-Tag) and CSP are landing-page concerns
       that have no meaning on JSON endpoints; X-Robots-Tag on an
       /api/* response wastes wire bytes and confuses scanners that
       expect API responses to be unindexed by default. The matcher
       below uses a negative lookahead so /api/* surfaces stay free
       of these headers — mirrors the middleware matcher's exclusion. */
    /* X-XSS-Protection is deliberately absent. The header only ever
       drove the legacy Chromium XSS auditor, which was removed in
       Chrome 78 and never implemented by Firefox or Safari; on the
       remaining old-Chromium tail the auditor is itself a cross-site
       information-leak vector. The CSP below is the mitigation that
       actually applies. Do not reintroduce it. */
    /* `next dev` compiles modules with `eval`, and the HMR client
       opens a websocket back to the dev server. Production must not
       allow either, so the two extra sources are added only when the
       dev server is the one answering - otherwise the CSP that ships is
       the one nobody can develop against, which is how it goes stale.
       `next build` and `next start` both leave NODE_ENV at production,
       so this cannot leak into a deployed header. */
    const isDev = process.env.NODE_ENV !== 'production';
    const scriptSrc = [
      "'self'",
      "'unsafe-inline'",
      ...(isDev ? ["'unsafe-eval'"] : []),
      'https://analytics.bernstein.run',
    ].join(' ');
    const connectSrc = [
      "'self'",
      ...(isDev ? ['ws://localhost:*', 'ws://127.0.0.1:*'] : []),
      'https://analytics.bernstein.run',
    ].join(' ');

    const pageSecurityHeaders = [
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
      { key: 'Reporting-Endpoints', value: reportingEndpoints },
      {
        key: 'Content-Security-Policy',
        value: `default-src 'self'; script-src ${scriptSrc}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; media-src 'self' https://patefona.com; connect-src ${connectSrc}; frame-src 'none'; frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; report-uri ${cspReportPath}; report-to csp-endpoint;`,
      },
      {
        key: 'X-Robots-Tag',
        value: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      },
    ];
    /* Crawler-discovery surfaces (llms.txt, ai.txt, agent-card, etc.)
       exist to be fetched by crawlers and agents, not to appear in
       search results. Per-path overrides below the broad matcher emit
       `noindex, follow` so the links inside them stay crawlable (e.g.
       agent-card -> MCP server cards; llms.txt -> canonical docs)
       while the discovery files themselves stay out of the index. */
    /* Lightweight headers safe to ship on /api/* too — content-type
       nosniff and frame-options are defence-in-depth even for JSON. */
    const apiSecurityHeaders = [
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    ];
    /* The Hanukkah article embeds one same-origin, self-contained gallery.
       Keep framing and optional location permission scoped to these paths. */
    const hanukkahHeaders = pageSecurityHeaders
      .filter(({ key }) => key === 'Content-Security-Policy' || key === 'Permissions-Policy')
      .map((header) => ({
        ...header,
        value: header.key === 'Content-Security-Policy'
          ? header.value.replace("frame-src 'none'", "frame-src 'self'")
          : 'camera=(), microphone=(), geolocation=(self), payment=()',
      }));
    return [
      /* Non-API surfaces — full security + crawler headers. */
      {
        source: '/((?!api/).*)',
        headers: pageSecurityHeaders,
      },
      {
        source: '/blog/miracles-with-receipts',
        headers: hanukkahHeaders,
      },
      {
        source: '/hanukkah/bernstein-hanukkah.html',
        headers: hanukkahHeaders,
      },
      /* Published JSON Schemas: schema media type, readable cross-origin
         by validators. See lib/published-urls.mjs. */
      ...publishedSchemaHeaders(),
      /* API surfaces — minimal defence-in-depth headers only. */
      {
        source: '/api/:path*',
        headers: apiSecurityHeaders,
      },
      /* Crawler-discovery file overrides — these match AFTER the broad
         pageSecurityHeaders matcher above so the X-Robots-Tag here wins.
         Keep this list narrow: only emit `noindex, follow` for files
         whose sole purpose is crawler/agent discovery. Any new utility
         route under this discipline goes here. */
      {
        source: '/llms.txt',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/llms-full.txt',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/llms-ctx.txt',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/spec/agent-failure-taxonomy/v0.1.json',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/ai.txt',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/agents.txt',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/humans.txt',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/404',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/agents.json',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/.well-known/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, follow' },
          { key: 'Cache-Control', value: DISCOVERY_CACHE_CONTROL },
        ],
      },
      /* Discovery surfaces are served straight out of `public/`.
         Override Next.js's default `public, max-age=0` so shared caches
         can serve these files without fetching the origin each time.
         They only change on deploy, so a one-hour shared TTL is safe;
         `stale-while-revalidate` keeps the edge warm. The TTL bounds
         staleness for the version and server URL in the agent card
         and openapi.yaml. */
      {
        source: '/manifest.json',
        headers: [
          /* The W3C-registered media type for a web app manifest.
             Next.js's static file server infers `application/json` from
             the extension, which strict validators (and iOS install
             prompts) reject. `send` only sets Content-Type when it is
             not already present, so setting it here wins. */
          { key: 'Content-Type', value: 'application/manifest+json; charset=utf-8' },
          { key: 'Cache-Control', value: DISCOVERY_CACHE_CONTROL },
        ],
      },
      {
        source: '/openapi.yaml',
        headers: [{ key: 'Cache-Control', value: DISCOVERY_CACHE_CONTROL }],
      },
      /* Edge-cacheable generated catalogue pages . 1-hour Cloudflare
         cache + 24-hour stale-while-revalidate so a content tweak takes
         minutes to propagate and the surface stays warm regardless. */
      {
        source: '/vs/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, s-maxage=3600, stale-while-revalidate=86400' },
        ],
      },
      /* `:path+` (one or more segments), not `:path*` (zero or more):
         the zero-segment form also matched the bare `/docs/cli`, so the
         index and its sub-pages shared one TTL. They should not. The
         index is a 308 to readthedocs and nothing else; the sub-pages,
         if any come back, are rendered content. Keeping the two matchers
         disjoint also means `/docs/cli` is covered by exactly one rule,
         so there is no question of whether a second Cache-Control
         replaces the first or joins it. */
      {
        source: '/docs/cli/:path+',
        headers: [
          { key: 'Cache-Control', value: 'public, s-maxage=3600, stale-while-revalidate=86400' },
        ],
      },
      /* `/docs/cli` is a permanent redirect to the canonical docs host
         (app/docs/cli/page.tsx calls `permanentRedirect`, so the status
         is 308). A 308 says the move is not coming back, so the edge may
         hold it far longer than a content page: a day, against the ten
         minutes the rendered surfaces get. `stale-while-revalidate`
         matches the rest of this config - it keeps the edge from
         blocking on the origin for the one request that lands just after
         expiry, which for a redirect an external link points at is the
         difference between a hop and a 504 during a deploy. */
      {
        source: '/docs/cli',
        headers: [
          { key: 'Cache-Control', value: 'public, s-maxage=86400, stale-while-revalidate=86400' },
        ],
      },
      /* Cache-control for the mostly-static surfaces. An explicit
         edge TTL avoids unnecessary SSR for `/`, `/cost` and `/blog/*`.
         Stale-while-revalidate lets the edge serve cached content
         while the origin warms up or restarts. */
      /* The two negotiable surfaces (`/` and `/blog/:slug`) split their
         Cache-Control on whether the request asked for markdown.

         Why this has to happen here and not in the route handler: these
         `headers()` entries are matched against the *incoming* path, so
         they still apply after middleware rewrites the request to
         /api/_markdown, and they win over whatever the handler set. The
         handler asks for `no-store`; without the split below it was
         being overwritten with `public, s-maxage=600` and the markdown
         body became edge-cacheable. A CDN generally ignores `Vary` for
         anything but Accept-Encoding, so a cached markdown body would
         then be replayed to the next browser asking for the same URL.

         The match is a case-insensitive substring test on Accept, which is
         looser than the q-value comparison in lib/markdown-negotiation.ts.
         The looseness only ever costs a cache entry: a request naming
         markdown weighted strictly below html gets HTML with `no-store`,
         which is uncached but correct (equal q=1 ties and higher weights
         get markdown with `no-store`). It cannot go the other way, and
         that asymmetry is the point. Browsers never send the token, so
         ordinary traffic keeps the ten-minute edge TTL. */
      {
        source: '/',
        has: [{ type: 'header', key: 'accept', value: MARKDOWN_ACCEPT }],
        headers: NEGOTIATED_MARKDOWN_HEADERS,
      },
      {
        source: '/',
        missing: [{ type: 'header', key: 'accept', value: MARKDOWN_ACCEPT }],
        headers: [
          { key: 'Cache-Control', value: 'public, s-maxage=600, stale-while-revalidate=3600' },
        ],
      },
      {
        source: '/cost',
        has: [{ type: 'header', key: 'accept', value: MARKDOWN_ACCEPT }],
        headers: NEGOTIATED_MARKDOWN_HEADERS,
      },
      {
        source: '/cost',
        missing: [{ type: 'header', key: 'accept', value: MARKDOWN_ACCEPT }],
        headers: [
          { key: 'Cache-Control', value: 'public, s-maxage=600, stale-while-revalidate=3600' },
        ],
      },
      {
        source: '/blog',
        headers: [
          { key: 'Cache-Control', value: 'public, s-maxage=600, stale-while-revalidate=3600' },
        ],
      },
      /* Same split as `/` above. See the comment there. */
      {
        source: '/blog/:slug',
        has: [{ type: 'header', key: 'accept', value: MARKDOWN_ACCEPT }],
        headers: NEGOTIATED_MARKDOWN_HEADERS,
      },
      {
        source: '/blog/:slug',
        missing: [{ type: 'header', key: 'accept', value: MARKDOWN_ACCEPT }],
        headers: [
          { key: 'Cache-Control', value: 'public, s-maxage=600, stale-while-revalidate=3600' },
        ],
      },
      /* Explicit `/*.md` page twins must never duplicate HTML in search
         indexes or inherit `/blog/:slug`'s shared HTML cache TTL (`:slug`
         also matches `foo.md`). Placed after `/blog/:slug` so `no-store`
         and `noindex, follow` win on every `.md` twin, followed by the
         two static discovery `.md` documents which keep their shared
         discovery TTL. */
      {
        source: '/:path*.md',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, follow' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
      {
        source: '/auth.md',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, follow' },
          { key: 'Cache-Control', value: DISCOVERY_CACHE_CONTROL },
        ],
      },
      {
        source: '/AGENTS.md',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, follow' },
          { key: 'Cache-Control', value: DISCOVERY_CACHE_CONTROL },
        ],
      },
    ];
  },
};

export default nextConfig;
