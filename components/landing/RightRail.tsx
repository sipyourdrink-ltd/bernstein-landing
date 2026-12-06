'use client';

/**
 * RightRail - evidence column for the ask-first hero (right 40 %).
 *
 * Stacks four single-purpose surfaces:
 *   1. Install snippet (segmented tabset: pipx / brew / uv / docker), with
 *      a follow-up `bernstein init` row directly under it. Both setup
 *      steps are shown verbatim rather than collapsed into one line.
 *   2. GitHub star row - paper-surface row with the 7-day delta. Star
 *      count fetched via /api/stats (same source the Nav uses) so the
 *      number stays consistent across nav & rail.
 *   3. Mini-stats grid (2×2) - adapters / closed PRs / contributors / $0.
 *      PR and contributor counts are server-fetched at the page level
 *      and threaded through as props.
 *   4. Fact list - verb→object table answering "what is bernstein".
 *
 * The column carries equal vertical weight to the ask box (its own bg +
 * border + 24 px padding) so it reads as a peer column, not a sidebar.
 * Below 1280 px css gives the ask box a bit more dominance; below 900 px
 * the column promotes above the ask block.
 */

import { useEffect, useState } from 'react';
import { SydIcon } from '@/components/icons/SydIcon';
import { formatStars } from '@/lib/format-stars';
import { withUtm } from '@/lib/utm';
import { MaestroRadioCard } from './MaestroRadioCard';
import {
  HanukkahInstallDecor, HanukkahDreidel, HanukkahOilJug,
} from '@/components/seasonal/HanukkahDecor';

interface RightRailProps {
  /**
   * Live adapter count, server-fetched from the bernstein registry.
   * Always present (the fetcher in `lib/adapter-count.ts` returns a
   * documented fallback rather than throwing or returning null).
   */
  adapterCount: number;
  /**
   * Total closed PRs (live from GitHub search API). null when the
   * search call failed - falls back to the hardcoded const below.
   * The previous `292 closed prs / mo` was a hardcoded placeholder
   * (it got pinned to the stars value by accident); this is the real
   * "closed PRs ever" total.
   */
  closedPrs: number | null;
  /**
   * Live contributor count from GitHub. null on outage; renders an em dash.
   */
  contributors: number | null;
}

/**
 * Hardcoded fallback for the contributor count if the GitHub API is
 * unreachable AND the ISR cache is cold. Update manually if the real
 * number drifts away from this for an extended outage.
 */
const CONTRIBUTORS_FALLBACK: number | null = null;
/**
 * Hardcoded fallback for the closed-PR total. Same outage-mode rule as
 * above. The ground-truth lives at
 * https://github.com/sipyourdrink-ltd/bernstein/pulls?q=is%3Apr+is%3Aclosed
 * and the live fetch in `lib/pkg-stats.ts::fetchPackageStats` reads the
 * same number via the search API.
 */
const CLOSED_PR_FALLBACK: number | null = null;

type Tab = { id: string; label: string; cmd: string };

const INSTALL_TABS: Tab[] = [
  { id: 'pipx', label: 'pipx', cmd: 'pipx install bernstein' },
  { id: 'brew', label: 'brew', cmd: 'brew tap chernistry/tap && brew install bernstein' },
  { id: 'uv', label: 'uv', cmd: 'uv tool install bernstein' },
  { id: 'docker', label: 'docker', cmd: 'docker run --rm ghcr.io/sipyourdrink-ltd/bernstein' },
];

/* The /api/stats endpoint already feeds the Nav - reuse it so the star
   count + (eventual) 7-day delta stay coherent across surfaces.

   STAR_FALLBACK: shown only if /api/stats is unreachable. Should be a
   real-ish recent value, NEVER a vibe number. Update when the live count
   moves materially away from this; the fallback is never visible to a
   live visitor with a working network.

   DELTA_FALLBACK: 0 on purpose. /api/stats does NOT yet return a real
   weekly delta - wiring that up is a separate ticket (snapshot stars
   to disk daily, expose `starsDelta7d`). Until then we render no delta
   chip rather than a hardcoded number that looks wrong against the
   live total (e.g. delta > total = absurd). When the API ships the
   field, the existing `delta > 0` guard below will start rendering it. */
const STAR_FALLBACK: number | null = null;
const DELTA_FALLBACK = 0;

export function RightRail({ closedPrs, contributors }: RightRailProps) {
  const resolvedClosedPrs: number | null = closedPrs ?? CLOSED_PR_FALLBACK;
  const resolvedContributors: number | null = contributors ?? CONTRIBUTORS_FALLBACK;
  const [activeTab, setActiveTab] = useState<string>('pipx');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [stars, setStars] = useState<number | null>(STAR_FALLBACK);
  const [delta, setDelta] = useState<number>(DELTA_FALLBACK);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (typeof data.stars === 'number' && data.stars > 0) {
          setStars(data.stars);
        }
        if (typeof data.starsDelta7d === 'number') {
          setDelta(data.starsDelta7d);
        }
      })
      .catch(() => {
        /* silent - fallback values stand */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const tab = INSTALL_TABS.find((t) => t.id === activeTab) ?? INSTALL_TABS[0];

  const onCopy = (id: string, cmd: string) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(cmd).then(() => {
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 1400);
    });
  };

  /* The sparkline was removed: its 12-bucket ascending shape was
     hand-tuned for visual rhythm rather than derived from real weekly
     data, and the page does not ship invented numbers. The row now
     renders the raw star count plus the delta chip when /api/stats
     supplies a real `starsDelta7d`. When the API grows a weekly bucket
     array, the sparkline can return backed by real numbers. */

  return (
    <aside className="v2-right-col hn-rail-slot" aria-label="install · github · evidence">
      {/* INSTALL - the primary action in this column. The sibling tiles
          (github row, mini-stats, fact list) are visually quieter via
          Tailwind utility classes layered on top of the existing v2-*
          CSS, so dropping the className additions reverts the emphasis. */}
      <div className="v2-install-frame">
        {/* No time estimate here: the previous "· 5 min" chip was a
            hand-typed figure with nothing behind it, and install time is
            dominated by the visitor's Python setup, not by us. */}
        <p className="v2-rc-label hn-install-label !text-[color:var(--accent)] !mb-2">
          Copy &amp; install
          <HanukkahInstallDecor />
        </p>
        <div className="v2-install" role="group" aria-label="install command">
          <div className="v2-install-tabs" role="tablist">
            {INSTALL_TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={t.id === activeTab}
                aria-controls={`install-body-${t.id}`}
                className={`v2-install-tab ${t.id === activeTab ? 'is-on' : ''}`.trim()}
                onClick={() => setActiveTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="v2-install-body !py-4" id={`install-body-${tab.id}`}>
            <span className="v2-install-cmd !text-[length:var(--text-base)]">
              <span className="v2-prompt">$</span>
              {tab.cmd}
            </span>
            <button
              type="button"
              className={`v2-install-copy ${copiedId === tab.id ? 'is-copied' : ''} !text-[length:var(--text-xs)] !py-2 !px-3 !font-semibold !bg-[color:var(--accent)] !text-[color:var(--bg-paper)] !border-[color:var(--accent)] hover:!bg-[color:var(--ink)] hover:!border-[color:var(--ink)]`.trim()}
              onClick={() => onCopy(tab.id, tab.cmd)}
              aria-label={`Copy command: ${tab.cmd}`}
            >
              {copiedId === tab.id ? 'copied' : 'Copy command'}
            </button>
          </div>
        </div>
        {/* `bernstein init` - demoted to a follow-up; smaller + muted so
            the primary install block above reads as the single CTA. */}
        <div
          className="v2-install opacity-60 !mt-2 hover:opacity-90 transition-opacity"
          role="group"
          aria-label="post-install init command"
        >
          <div className="v2-install-body !py-2">
            <span className="v2-install-cmd !text-[length:var(--text-xs)]">
              <span className="v2-prompt">$</span>bernstein init
            </span>
            <button
              type="button"
              className={`v2-install-copy ${copiedId === 'init' ? 'is-copied' : ''}`.trim()}
              onClick={() => onCopy('init', 'bernstein init')}
              aria-label="copy bernstein init command"
            >
              {copiedId === 'init' ? 'copied' : 'copy'}
            </button>
          </div>
        </div>
      </div>

      {/* GITHUB ROW + featured-in popover.
          The wrapper exists purely to host the hover/focus tooltip below
          the star CTA. The CTA itself stays a single anchor so screen
          readers / keyboard users still hit it as one tab stop; the
          tooltip is an additional anchor that becomes reachable via the
          wrapper's :focus-within state.
          The row sits on the same paper surface as the mini-stats tiles
          below it (see .v2-gh-row in styles/ux-redesign.css) so it no
          longer out-shouts the install block above. Hover raises the
          border contrast instead of changing opacity, so the row stays
          clearly clickable at every state. */}
      <div className="v2-gh-wrap">
        <a
          href={withUtm('https://github.com/sipyourdrink-ltd/bernstein', {
            source: 'bernstein.run',
            medium: 'outbound-link',
            campaign: 'hero-rail-star',
          })}
          className="v2-gh-row"
          target="_blank"
          rel="noopener noreferrer"
          /* No custom aria-label: the visible content (star icon is
             aria-hidden below, "star on github", the live count, and the
             7-day delta chip when shown) already reads as a complete
             accessible name. A previous custom label inserted "bernstein"
             between "star" and "on github", so the accessible name no
             longer contained the visible text verbatim - a WCAG 2.5.3
             label-in-name failure (axe/Lighthouse audit 2026-09-23) - and
             it dropped the delta chip the visible row shows. */
        >
          <div className="v2-gh-left">
            <SydIcon name="star-fill" size={14} className="v2-gh-star" style={{ verticalAlign: 0 }} />
            <span>star on github</span>
          </div>
          <div className="v2-gh-right">
            <span className="v2-gh-count">
              {formatStars(stars)}
              {/* Only render the chip when the delta is plausibly real:
                  positive AND less than the current total (delta >= total
                  would mean the project had ≤0 stars 7 days ago - absurd
                  for an established repo). It is the only weekly number
                  in this row now that the sparkline is gone. */}
              {stars !== null && delta > 0 && delta < stars && (
                <span className="v2-gh-delta">+{delta} / 7d</span>
              )}
            </span>
          </div>
        </a>
        <a
          /* Anchors the README's `### mentioned in` section. */
          href={withUtm('https://github.com/sipyourdrink-ltd/bernstein#mentioned-in', {
            source: 'bernstein.run',
            medium: 'outbound-link',
            campaign: 'hero-rail-featured',
          })}
          className="v2-gh-tooltip"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span className="v2-gh-tooltip-body">
            also picked up by awesome lists, newsletters &amp; peer projects
          </span>
          <span className="v2-gh-tooltip-cta">see mentioned in <SydIcon name="arrow-right" size={11} /></span>
        </a>
      </div>

      {/* The standalone "read the docs" row and the "read the code" strip
          that used to sit here were removed 2026-09-18: Nav already
          carries one canonical Docs entry, and stacking two more
          read-the-docs CTAs directly under the install block just
          repeated it twice in the same fold. The code-map links (github /
          deepwiki / docs) still render once, in the footer - see
          Footer.tsx. */}

      {/* MINI STATS - opacity dampens the 4-tile grid + sponsor + /cost
          row so they read as supporting evidence rather than competing
          for the same attention as the install block. Hover restores
          full contrast on interactive tiles. */}
      <div className="opacity-70 hover:opacity-100 transition-opacity hn-stats-slot">
        <p className="v2-rc-label">today</p>
        <HanukkahDreidel />
        <div className="v2-mini-stats" role="list">
          <div className="v2-ms" role="listitem">
            <div className="v2-ms-n">55</div>
            <div className="v2-ms-l">selectable CLI agent adapter names</div>
          </div>
          <a
            className="v2-ms v2-ms-link"
            role="listitem"
            href={withUtm(
              'https://github.com/sipyourdrink-ltd/bernstein/pulls?q=is%3Apr+is%3Aclosed',
              {
                source: 'bernstein.run',
                medium: 'outbound-link',
                campaign: 'hero-rail-prs',
              },
            )}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={
              resolvedClosedPrs === null
                ? 'closed pull requests on github'
                : `${resolvedClosedPrs} closed pull requests on github`
            }
          >
            <div className="v2-ms-n">
              {resolvedClosedPrs === null
                ? '-'
                : resolvedClosedPrs.toLocaleString('en-US')}
            </div>
            <div className="v2-ms-l">closed prs</div>
          </a>
          <a
            className="v2-ms v2-ms-link"
            role="listitem"
            href={withUtm(
              'https://github.com/sipyourdrink-ltd/bernstein/graphs/contributors',
              {
                source: 'bernstein.run',
                medium: 'outbound-link',
                campaign: 'hero-rail-contributors',
              },
            )}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={
              resolvedContributors === null
                ? 'contributors on github'
                : `${resolvedContributors} contributors on github`
            }
          >
            <div className="v2-ms-n">{resolvedContributors ?? '-'}</div>
            <div className="v2-ms-l">contributors</div>
          </a>
          <div className="v2-ms" role="listitem">
            <div className="v2-ms-n">~$0</div>
            <div className="v2-ms-l">to install</div>
          </div>
          {/* Cost-calculator companion tile. Sits as a full-width row under
              the 2×2 grid (gridColumn: 1 / -1) so it visually pairs with the
              sponsor tile above without reshuffling the grid rhythm.
              /cost was previously three internal hops from the front
              page, which is why it is surfaced here. */}
          <a
            href="/cost"
            className="v2-ms v2-ms-link"
            role="listitem"
            style={{ gridColumn: '1 / -1' }}
            aria-label="/cost · what does it cost to run?"
          >
            <div className="v2-ms-n">/cost</div>
            <div className="v2-ms-l">what does it cost to run? <SydIcon name="arrow-right" size={11} /></div>
          </a>
        </div>
      </div>

      {/* FACT LIST - verb → object. Opacity dampens the list so the
          install block above stays the primary action in the column. */}
      <div className="opacity-70">
        <p className="v2-rc-label">what bernstein is</p>
        <dl className="v2-fact">
          <div className="v2-row">
            <dt className="v2-k">runs</dt>
            <dd className="v2-v">
              cli coding agents <em>in parallel</em>
            </dd>
          </div>
          <div className="v2-row">
            <dt className="v2-k">isolates</dt>
            <dd className="v2-v">each in its own git worktree</dd>
          </div>
          <div className="v2-row">
            <dt className="v2-k">verifies</dt>
            <dd className="v2-v">
              lint · types · tests <em>per diff</em>
            </dd>
          </div>
          <div className="v2-row">
            <dt className="v2-k">merges</dt>
            <dd className="v2-v">only what passes</dd>
          </div>
          <div className="v2-row">
            <dt className="v2-k">closes</dt>
            <dd className="v2-v">
              research · datasets · audit packs <em>on artifact
              contracts with signed lineage receipts</em>
            </dd>
          </div>
          <div className="v2-row">
            <dt className="v2-k">extends</dt>
            <dd className="v2-v">
              with{' '}
              <a
                href={withUtm(
                  'https://github.com/sipyourdrink-ltd/bernstein-addons/tree/main/plugins/org-kit',
                  {
                    source: 'bernstein.run',
                    medium: 'outbound-link',
                    campaign: 'hero-rail-org-kit',
                  },
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                org-kit
              </a>{' '}
              <em>(roles · SOPs · workflows)</em> &amp;{' '}
              <a
                href={withUtm(
                  'https://github.com/sipyourdrink-ltd/bernstein-addons',
                  {
                    source: 'bernstein.run',
                    medium: 'outbound-link',
                    campaign: 'hero-rail-plugins',
                  },
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                plugins
              </a>
            </dd>
          </div>
          <div className="v2-row">
            <dt className="v2-k">runs on</dt>
            <dd className="v2-v">your laptop, on-prem, air-gapped</dd>
          </div>
        </dl>
      </div>

      <MaestroRadioCard />
      <HanukkahOilJug />
    </aside>
  );
}
