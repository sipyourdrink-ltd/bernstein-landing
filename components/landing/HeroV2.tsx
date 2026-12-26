/**
 * The artwork, lede and setup guide render on the server. The docs
 * assistant mounts separately so the visitor can start with either
 * the live demo or a local installation before hydration.
 */

import { ReactNode } from 'react';
import Image from 'next/image';
import { HeroIllustration } from '@/components/design/Illustrations';
import { homeAssetUrl } from '@/lib/home-asset-url';
import { RightRail } from './RightRail';
import { QuickInstall } from './QuickInstall';
import { Mahler2Link } from './Mahler2Link';
/* Both figures are baked at build time by the prebuild step - the
   adapter count from the bernstein registry, the version from the
   latest release tag. They are the fallbacks used when the
   request-time lookups below fail, and they exist because the literals
   that used to sit here went stale silently between releases. */
import adapterCountData from '@/data/adapter-count.json';
import versionData from '@/data/bernstein-version.json';

interface HeroV2Props {
  /**
   * The DocsBot panel - passed in from the page so the panel itself can
   * be a `dynamic()` import (ssr: false) and HeroV2 stays a server-rendered
   * component for the heading + lede.
   */
  docsBot: ReactNode;
  /**
   * Supplied by the page for the evidence rail, with a build-time fallback.
   */
  adapterCount?: number;
  /** Total closed PRs (live from GitHub search API). null on outage. */
  closedPrs?: number | null;
  /** Live contributor count via GitHub API. null on outage. */
  contributors?: number | null;
  /**
   * Published post count, counted from `content/blog/` at build time by
   * the page. Rendered in the ask-the-docs kicker, which advertises what
   * the bot is grounded in. It was a hardcoded 14 while the directory
   * held nineteen posts, so the kicker undersold the corpus by a third.
   */
  postCount: number;
}

/**
 * Default adapter count when the page hasn't threaded a server-fetched
 * value through yet. Baked at build time from the bernstein registry, so
 * it tracks the same source the live fetch reads rather than needing a
 * manual bump on registry drift. The live fetch supersedes it on every
 * render that reaches upstream.
 */
const DEFAULT_ADAPTER_COUNT = adapterCountData.count;

/**
 * Fallback for the version pill. Used when GitHub is unreachable AND the
 * ISR cache is cold. Baked at build time from the latest release tag
 * (falling back to the offline floor in lib/version.ts), so the worst
 * case is the version that was current when the image was built rather
 * than whenever someone last remembered to edit this line.
 */
const VERSION_FALLBACK = `v${versionData.version}`;
/* Hard upstream timeout. Mirrors the per-request AbortController
   pattern from `app/api/stats/route.ts` (4320057): the homepage SSR
   awaits this on the render path, so a slow GitHub call must not pin
   the render handler open until the edge times out. 2s ceiling; on
   timeout we fall through to VERSION_FALLBACK like every other error
   path here. */
const VERSION_FETCH_TIMEOUT_MS = 2000;

/**
 * Latest release tag from the public bernstein repo.
 *
 * One-hour ISR cache via Next's `next: { revalidate: 3600 }`. Returns
 * the hardcoded fallback on any 4xx/5xx/timeout/network error. We
 * expose an OPTIONAL `GITHUB_TOKEN` so an operator who hits the
 * 60/hr unauthenticated rate limit can opt into the 5000/hr
 * authenticated tier without making the token a hard dependency.
 */
async function fetchLatestVersionTag(): Promise<string> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), VERSION_FETCH_TIMEOUT_MS);
  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }
    const res = await fetch(
      'https://api.github.com/repos/sipyourdrink-ltd/bernstein/releases/latest',
      { headers, next: { revalidate: 3600 }, signal: ac.signal },
    );
    if (!res.ok) return VERSION_FALLBACK;
    const data = (await res.json()) as { tag_name?: unknown };
    if (typeof data.tag_name !== 'string' || !data.tag_name.trim()) {
      return VERSION_FALLBACK;
    }
    /* GitHub release tags conventionally start with "v"; lowercase
       to match the editorial voice ("v3.12.0 shipping"). */
    return data.tag_name.trim().toLowerCase();
  } catch {
    /* Network error / DNS / AbortController timeout - same fallback
       path as the non-200 branch. We never throw upward; the pill must
       always render. */
    return VERSION_FALLBACK;
  } finally {
    clearTimeout(timer);
  }
}

export async function HeroV2({
  docsBot,
  adapterCount,
  closedPrs = null,
  contributors = null,
  postCount,
}: HeroV2Props) {
  const versionTag = await fetchLatestVersionTag();
  const resolvedAdapterCount = adapterCount ?? DEFAULT_ADAPTER_COUNT;

  return (
    <section className="v2-hero" aria-labelledby="hero-heading">
      {/* The visual and keyboard order match on narrow screens. */}
      <div className="v2-hero-lede">
        <div className="v2-hero-heading">
          <div className="v2-hero-pre" role="note" aria-label="release status">
            <span className="v2-stamp">
              <span className="pulse" aria-hidden="true" />
              {versionTag} shipping
            </span>
            <span className="v2-meta">apache 2.0 · on-prem</span>
          </div>
          {/* The spaces keep the headline readable when tags are stripped. */}
          <h1 id="hero-heading">
            <span className="v2-h1-line">several ai agents.</span>{' '}
            <span className="v2-h1-line">one governance layer.</span>{' '}
            <span className="v2-h1-line">every run provable.</span>
          </h1>
          <Image className="spines-hero-rule" src="/brand/spines/rule.svg" alt="" width={640} height={24} />
        </div>
        <HeroIllustration
          className="v2-hero-art"
          src="/illustrations/lion-unicorn.svg"
          width={1448}
          height={1086}
          alt="A lion and a unicorn reach for the same locked computer mouse."
        />
        <div>
          <p className="v2-sub">
            bernstein is an open-source governance layer for ai agents.
            it runs coding agents in parallel, each in its own git worktree.
            you set the merge rules. bernstein checks the changes and records each decision.
          </p>
          <p className="v2-hero-demo">
            <a href="https://demo.bernstein.run/" target="_blank" rel="noopener noreferrer">
              open the live demo <span aria-hidden="true">↗</span>
            </a>
            <span>read-only · no sign-in</span>
          </p>
        </div>
        <Mahler2Link />
      </div>

      <QuickInstall scriptUrl={homeAssetUrl('quick-install.js')} />

      <div className="v2-hero-ask">
        {/* Each item carries its own leading separator; the row is pulled
            left by one separator width and the kicker clips it, so the
            separator that starts any wrapped line is hidden. */}
        <div className="v2-docs-kicker">
          <div className="v2-docs-kicker-row">
            <span>
              <span className="sep" aria-hidden="true">·</span>ask the docs
            </span>
            <span>
              <span className="sep" aria-hidden="true">·</span>grounded in
              source + {postCount} posts
            </span>
            <span>
              <span className="sep" aria-hidden="true">·</span>cited
            </span>
          </div>
        </div>

        {/* `#ask` lives on the server-rendered heading: the bot itself
            mounts client-side, so a hash on the section would not be in
            the HTML the browser scrolls on load. */}
        <h2 id="ask" className="v2-ask-h">
          ask <em>anything</em>.
        </h2>

        {/* DocsBot mounts here. Pre-allocated min-height in the bot's own
            CSS keeps CLS at 0 during streaming. */}
        {docsBot}
      </div>

      {/* RIGHT COLUMN - evidence rail */}
      <RightRail
        adapterCount={resolvedAdapterCount}
        closedPrs={closedPrs}
        contributors={contributors}
      />
    </section>
  );
}
