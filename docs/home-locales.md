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
The installation prompt, commands, original blog posts, actual documentation
inquiry, demo interface and technical downloads retain their original language.
The inquiry form labels that boundary and opens the existing English question
surface with the original query. It does not translate or submit to a second
assistant. Legal documents retain their existing English destinations.

Without scripts, installation disclosures and commands remain readable,
gallery fragment links switch previews, full-size images open normally and
the inquiry form works. The newsletter links to the existing English form.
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
