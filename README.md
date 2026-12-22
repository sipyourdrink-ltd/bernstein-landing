<div align="center">

<img alt="" src="docs/readme-logo.svg" width="336">

### the source of [bernstein.run](https://bernstein.run)

[![ci](https://github.com/sipyourdrink-ltd/bernstein-landing/actions/workflows/ci.yml/badge.svg)](https://github.com/sipyourdrink-ltd/bernstein-landing/actions/workflows/ci.yml)
[![codeql](https://github.com/sipyourdrink-ltd/bernstein-landing/actions/workflows/codeql.yml/badge.svg?branch=master)](https://github.com/sipyourdrink-ltd/bernstein-landing/actions/workflows/codeql.yml)
[![openssf scorecard](https://api.securityscorecards.dev/projects/github.com/sipyourdrink-ltd/bernstein-landing/badge)](https://scorecard.dev/viewer/?uri=github.com/sipyourdrink-ltd/bernstein-landing)
[![next.js](https://img.shields.io/badge/next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![licence](https://img.shields.io/github/license/sipyourdrink-ltd/bernstein-landing)](LICENSE)

[site](https://bernstein.run) &middot; [the orchestrator](https://github.com/sipyourdrink-ltd/bernstein) &middot; [docs](https://docs.bernstein.run/) &middot; [contributing](CONTRIBUTING.md) &middot; [security](SECURITY.md)

</div>

---

This repository is the website, not the software it describes.

[Bernstein](https://github.com/sipyourdrink-ltd/bernstein) is an open-source
governance layer for AI agents: a deterministic scheduler with no model in the
coordination loop, running agents in parallel, gating what they produce, and
recording every step so a run can be verified afterwards, offline, from the
artifacts alone. Bernstein offers 55 selectable CLI agent adapter names. CLI coding
agents work out of the box, and the same layer governs any agent workload.
Bugs and features in *that* belong in
[its tracker](https://github.com/sipyourdrink-ltd/bernstein/issues).

What lives here is the Next.js app that documents it — pages, copy, structured
data, and the machine-readable surfaces (`/llms.txt`, `/agents.txt`,
`/.well-known/mcp.json`) that let a crawler or an agent read the project
without scraping HTML.

The hosted read-only verifier at `https://mcp.bernstein.run/mcp` supports MCP
`2026-07-28` alongside the retained `2025-11-25`, `2025-06-18`, and `2025-03-26`
handshakes. The local orchestration tools described in `mcp-server.json` run
in the operator's Bernstein installation. The production deployment also carries
a host-supplied docs-QA route at `/api/a2a`: it answers documentation questions
through A2A 1.0 `SendMessage` and retains legacy `message/send` compatibility.
It returns messages, does not execute orchestration tasks, and does not offer
streaming or push notifications. Its A2A card, catalogs, and discovery links
appear only with `BERNSTEIN_DOCS_A2A_ENABLED=1` and a configured retrieval service.
Set that flag only on a deployment that includes the corresponding host-supplied
route and its A2A 1.0 adapter. A plain checkout leaves it unset and returns 404
at `/.well-known/agent-card.json`. Deployment must preserve the existing host
overlay; the public Git tree alone is not a complete production source bundle.
Both `/.well-known/mcp.json` and `/.well-known/mcp/server-card.json` serve the
same SEP-2127 remote MCP Server Card. The local tool reference at
`/mcp-server.json` is separate from that remote discovery contract.

## Why it is public

Two reasons, both practical.

A site that argues for auditability and cannot be audited is an odd thing. Every
number this tree renders — the adapter count, the version — comes from a
checked-in data file with a generator next to it, regenerated at build time
from upstream release data, and you can read both.

And corrections get cheaper. Claims about software go stale; opening a pull
request against the sentence is faster than describing it in an issue. The
[content correction](.github/ISSUE_TEMPLATE/content_correction.yml) template
exists for exactly that.

## What is not here

Some of what bernstein.run serves is supplied by the host and is deliberately
absent from this repository: the retrieval and summarisation service behind
`/#ask`, the mailing-list plumbing, comparison pages and datasets, and the
deploy units.

This is not a stripped build. `npm run build` completes on a fresh clone and
prerenders the whole site; the routes that need a host service are the ones you
will not find, and `scripts/prebuild.mjs` prints each step it skips. Nothing
fails silently.

## Run it

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>. No credentials required — every integration
fails closed and hides its own entry point when unconfigured. `.env.example`
documents the seams if you want to wire your own.

```bash
npm run lint        # eslint
npx tsc --noEmit    # types
npm test            # node:test, no framework
npm run build       # prerenders ~100 routes; the real check
```

`npm run build` is the one that matters. Most of this site is static, so a page
that throws does it at build time and nowhere else.

## Layout

| Path | What it holds |
|---|---|
| `app/` | routes — pages, API handlers, and the machine-readable surfaces |
| `components/` | presentational components, grouped by the surface they serve |
| `content/` | blog posts and long-form copy as MDX |
| `lib/` | data access, SEO and structured-data builders, small utilities |
| `data/` | generated catalogues and counts, checked in so a build needs no network |
| `scripts/` | the generators that write `data/`, run by `prebuild` |
| `styles/` | design tokens and per-surface CSS |

## Recommendations

The shared footer links to TRACE, AgenTrust and Claude with Bernstein's own
recommendation badges. The English React footer and the Russian, Simplified
Chinese and Hindi homepages use the same destinations and local SVG assets.
The heading and accessible image labels follow the page language; the brand
artwork remains in English.

Badge files live in `public/brand/recommendations/`; `recommendations.lock.json`
pins their canonical design revision and byte hashes. The source SVGs are 20 px
high; the footer displays them at 28 px, wraps the row and keeps links at least
44 px high. Both colour schemes are available without JavaScript.

## Voice

The copy has rules, and they are enforced by tests rather than by taste:
lowercase headings, concrete nouns, no superlatives, and no claim that cannot be
followed to a source. `tests/voice-banned-words.test.ts` fails on the words
this project does not use. If a change reads like an advert, that test is
usually already telling you so.

## Contributing

Corrections, accessibility fixes, broken links, and copy that has aged badly are
all welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). Ideas about the
orchestrator itself go to
[its tracker](https://github.com/sipyourdrink-ltd/bernstein/issues) instead.

---

Brand assets belong to Alex Chernysh; the brand
system itself lives in the
[orchestrator repository](https://github.com/sipyourdrink-ltd/bernstein).

© Alex Chernysh · [MIT](LICENSE)

## Shared metadata snapshot

Canonical identity is pinned in `data/shared-seo.json` and `seo.lock.json`. Normal tests and builds verify the committed bytes offline; they require no source-repository access or CI credentials. Rich page metadata, localized content, crawl restrictions and the complete sitemap remain owned by this application.

To refresh a reviewed source revision, run `SYNC_SEO=1 SEO_REF=<full-40-character-commit> SEO_LOCAL_DIR=<local-source-checkout> node scripts/sync-seo.mjs`. The refresh reads only public inputs and generators at that committed revision, never private operational data or working-tree edits. Commit the snapshot and lock together.

