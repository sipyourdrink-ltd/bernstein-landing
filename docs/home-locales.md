# Localized homepages

English remains at `/`. Russian, Simplified Chinese and Hindi have complete
static HTML documents at `/ru`, `/zh-hans` and `/hi`. The route handlers share
copy, a renderer and local progressive controls. They do not alter the global
layout, request headers, middleware, existing English pages or their cache mode.

Each document identifies its language and canonical URL, and links reciprocally
to all four homes plus the English `x-default`. The sitemap uses the same map.
Language selection uses ordinary links and does not save a new preference.

The introductions, installation controls, gallery captions, workflow stages,
audit explanation, FAQ, newsletter controls and navigation are localized.
Installation commands, original blog posts, documentation, demo interface
and technical downloads retain their original language. The four homepages
use the same docs panel at `#ask`, link to their localized privacy notice and
offer a plain external link to Bernstein on DeepWiki. No query is attached.

The default panel explains the pause. Only a build explicitly cleared for
direct access (`BERNSTEIN_DEEPWIKI_CLIENT=approved`) renders the optional
question form and allows the exact MCP endpoint in the homepage connection
policy. In Docker this setting is a build argument.
Changing a running container's environment cannot switch a compiled page.
A new build without that value returns to the paused panel. Reload
the document to pick up the changed policy. This setting does not change
the separate machine API or the gateway's server-side provider configuration.

The direct form requires a local 18+ confirmation and agreement to Cognition's
terms. No birth date is collected. The confirmation is cleared on page exit.
Submitting the form sends one question directly from the visitor's browser
to Cognition for the public Bernstein repository. There is no automatic
submission, history, secondary provider, retry or credential. The site
displays plain text and links to matching repository sources. The answer
can reflect an older revision. Stopping the request cannot retract content
already sent. See the privacy notice for third-party data handling.

Without scripts, installation disclosures and commands remain readable,
gallery fragment links switch previews, full-size images open normally and
the docs and external wiki links work. The newsletter links to the existing English form.
Scripts add clipboard feedback, a gallery dialog, dismissal and the existing
newsletter endpoint. No new storage key, tracking argument or runtime dependency
on a sibling product is introduced.

The original site fonts and their complete license texts are copied locally
under `public/home-fonts`. `data/home-locale-assets.json` records the original
source revision, paths and SHA256 digests. The build checks both source and
public copies before writing new output. Existing ecosystem links retain their
separate `ecosystem.lock.json` pin. Font fallback supplies non-Latin glyphs as it
does elsewhere on the site.

Validate with `npm test`, `npm run lint`, a production build, and
`playwright test tests/e2e/home-locales.spec.ts` against the local build. The
browser suite covers reciprocal metadata, forged locale headers, four widths,
no script, enlarged text, clipboard fallback, gallery focus, dismissal across
reload and a mocked newsletter response. Never submit a real inquiry or mailing
list entry as a test.


For each build mode, use the same environment for the web server and
`playwright test tests/e2e/deepwiki-client.spec.ts`. The suite intercepts MCP
requests locally. Run `node --test --experimental-strip-types tests/deepwiki-mcp.test.ts`
for the protocol and cancellation checks.
