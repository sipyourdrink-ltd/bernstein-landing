import { introCopy } from './intro-copy.ts';
import { introAlternates, introLanguages, type TranslatedIntro } from './intro-locales.ts';
import { homeCopy } from './home-copy.ts';
import { homeAssetUrl } from './home-asset-url.ts';
import { homeInstall } from './home-install.ts';
import { mahler2 } from './mahler2.ts';
import { homeDemo, homeEvidence, homeHeader, homeMentions } from './home-chrome.ts';
import { homeSections, type FeaturedPost } from './home-sections.ts';
import type { HomeStats } from './home-facts.ts';
export { homeInstallCommands } from './home-install.ts';
import { BETA_NOTICE_DISMISS_KEY, BETA_NOTICE_HIDE_SCRIPT } from '../components/landing/beta-notice-data.ts';
import ecosystem from '../data/ecosystem.json' with { type: 'json' };
import version from '../data/bernstein-version.json' with { type: 'json' };

const origin = 'https://bernstein.run';

function escape(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function languageLinks(current: string): string {
  return introLanguages.map(item => `<a href="${item.path}" lang="${item.lang}" hreflang="${item.lang}"${item.id === current ? ' aria-current="page"' : ''}>${item.name}</a>`).join('');
}

export function localizedHomeResponse(
  id: TranslatedIntro['id'],
  posts: FeaturedPost[] = [],
  stats: HomeStats = { stars: null, closed_prs: null, contributors: null, postCount: posts.length },
): Response {
  const locale = introLanguages.find((item): item is TranslatedIntro => item.id === id)!;
  const copy = homeCopy[id];
  const intro = introCopy[id];
  const item = mahler2(id);
  const canonical = origin + locale.path;
  const title = `${intro.title} | Bernstein`;
  const targets = Object.fromEntries(ecosystem.map(item => [item.id, item.href]));
  const html = `<!doctype html>
<html lang="${locale.lang}" data-product="bernstein"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(intro.description)}">
<link rel="canonical" href="${canonical}">
${Object.entries(introAlternates).map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${href}">`).join('\n')}
<meta property="og:type" content="website"><meta property="og:site_name" content="Bernstein"><meta property="og:locale" content="${locale.og}"><meta property="og:url" content="${canonical}"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(intro.description)}"><meta property="og:image" content="${origin}/brand/spines/social-light.png">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(intro.description)}"><meta name="twitter:image" content="${origin}/brand/spines/social-light.png">
<link rel="icon" href="/brand/spines/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${homeAssetUrl('home-layout.css')}">
<link rel="stylesheet" href="/home-locales.css?v=2">
<script src="/home-locales.js?v=2" defer></script>
<script src="${homeAssetUrl('home-install.js')}" defer></script>
<script src="/home-sections.js" defer></script>
</head><body id="top" data-home-locale="${id}" data-copy-label="${copy.copy}" data-copied-label="${copy.copied}" data-copy-error="${copy.copyUnavailable}">
${homeHeader(locale, stats.stars, languageLinks(id))}
<main id="main" tabindex="-1">
  <section class="v2-hero" aria-labelledby="hero-heading">
    <div class="v2-hero-lede">
      <div class="v2-hero-heading">
        <div class="v2-hero-pre">
          <span class="v2-stamp"><span class="pulse" aria-hidden="true"></span><span translate="no">v${version.version}</span> ${copy.release}</span>
          <span class="v2-meta">${copy.licensed}</span>
        </div>
        <h1 id="hero-heading">${copy.headline.map(line => `<span class="v2-h1-line">${escape(line)}</span>`).join(' ')}</h1>
        <img class="spines-hero-rule" src="/brand/spines/rule.svg" alt="" width="640" height="24">
      </div>
      <figure class="syd-illustration syd-illustration--hero v2-hero-art">
        <img src="/illustrations/lion-unicorn.svg" width="1448" height="1086" fetchpriority="high" alt="${escape(copy.heroAlt)}">
      </figure>
      <div><p class="v2-sub">${escape(copy.lede)}</p>${homeDemo(id)}</div>
      ${item ? `<p id="mahler2" class="v2-sister"><a href="${escape(item.href)}"><svg class="v2-sister-mark" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false"><path d="M10 25V7l8 8 9-12v18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"></path><ellipse cx="6.5" cy="25" rx="5" ry="3.6" transform="rotate(-22 6.5 25)"></ellipse><ellipse cx="23.5" cy="21" rx="5" ry="3.6" transform="rotate(-22 23.5 21)"></ellipse></svg><span class="v2-sister-words"><span class="v2-sister-ask">${escape(item.question)} <span class="v2-sister-go"><span class="v2-sister-name">${escape(item.state === 'released' ? item.download : item.see)}</span> <span aria-hidden="true">↗</span></span></span><span class="v2-sister-fact">${item.state === 'expected' ? `${escape(item.free)} · ${escape(item.expected)} <time datetime="${escape(item.date)}">${escape(item.dateLabel)}</time>` : escape(item.released)}</span></span></a></p>` : ''}
    </div>
    ${homeInstall(id)}
    ${homeEvidence(id, stats)}
  </section>
  <aside id="beta-notice" class="beta-notice" aria-label="${copy.notice}">
    <p class="beta-notice__text">${copy.workflowLead} <a class="beta-notice__link" href="${targets.yople}">${copy.workflowLabel}</a>. ${copy.infrastructureLead} <a class="beta-notice__link" href="${targets.roplu}">${copy.infrastructureLabel}</a>.</p>
    <button class="beta-notice__close" type="button" data-dismiss-notice aria-label="${copy.dismiss}" hidden>×</button>
  </aside><script>${BETA_NOTICE_HIDE_SCRIPT}</script>
  ${homeMentions(id)}
  ${homeSections(id, posts)}
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: intro.description, url: canonical, inLanguage: locale.lang, isPartOf: { '@id': origin + '/#website' } }).replaceAll('<', '\\u003c')}</script>
</body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Language': locale.lang } });
}

export const localizedDismissKey = BETA_NOTICE_DISMISS_KEY;
