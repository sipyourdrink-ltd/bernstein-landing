import type { TranslatedIntro } from './intro-locales.ts';

export type RecommendationLocale = 'en' | TranslatedIntro['id'];

export const RECOMMENDATIONS = [
  { id: 'trace', name: 'TRACE', href: 'https://trace.agentrust-io.com/', width: 228 },
  { id: 'agentrust', name: 'AgenTrust', href: 'https://agentrust-io.com/', width: 247 },
  { id: 'claude', name: 'Claude', href: 'https://claude.com/', width: 228 },
] as const;

export const recommendationCopy = {
  en: { heading: 'we recommend', label: 'Bernstein recommends' },
  ru: { heading: 'рекомендуем', label: 'Bernstein рекомендует' },
  'zh-hans': { heading: '我们推荐', label: 'Bernstein 推荐' },
  hi: { heading: 'हमारी सिफ़ारिशें', label: 'Bernstein की सिफ़ारिश:' },
} as const;

export function recommendationBadge(id: (typeof RECOMMENDATIONS)[number]['id'], theme: 'light' | 'dark') {
  return `/brand/recommendations/bernstein-recommends-${id}-${theme}.svg`;
}

/** The translated homepages are static HTML routes, outside the React layout. */
export function recommendationsHtml(locale: RecommendationLocale): string {
  const copy = recommendationCopy[locale];
  return `<nav class="footer-recommendations" aria-labelledby="footer-recommendations-title">
<h2 id="footer-recommendations-title">${copy.heading}</h2>
<ul role="list">${RECOMMENDATIONS.map(item => `<li><a href="${item.href}"><picture>
<source media="(prefers-color-scheme: dark)" srcset="${recommendationBadge(item.id, 'dark')}">
<img src="${recommendationBadge(item.id, 'light')}" width="${item.width}" height="20" loading="lazy" decoding="async" alt="${copy.label} ${item.name}">
</picture></a></li>`).join('')}</ul>
</nav>`;
}
