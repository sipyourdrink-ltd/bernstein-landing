import type { TranslatedIntro } from './intro-locales.ts';

export type RecommendationLocale = 'en' | TranslatedIntro['id'];

export const RECOMMENDATIONS = [
  { id: 'trace', name: 'TRACE', href: 'https://trace.agentrust-io.com/' },
  { id: 'agentrust', name: 'AgenTrust', href: 'https://agentrust-io.com/' },
  { id: 'claude', name: 'Claude', href: 'https://claude.com/' },
] as const;

export const recommendationCopy = {
  en: { heading: 'we recommend', label: 'Bernstein recommends' },
  ru: { heading: 'рекомендуем', label: 'Bernstein рекомендует' },
  'zh-hans': { heading: '我们推荐', label: 'Bernstein 推荐' },
  hi: { heading: 'हमारी सिफ़ारिशें', label: 'Bernstein की सिफ़ारिश:' },
} as const;

/** The translated homepages are static HTML routes, outside the React layout. */
export function recommendationsHtml(locale: RecommendationLocale): string {
  const copy = recommendationCopy[locale];
  return `<nav class="footer-recommendations" aria-label="${copy.label}">
<span class="footer-recommendations-label">${copy.heading}</span>
<ul role="list">${RECOMMENDATIONS.map((item, index) => `<li>${index > 0 ? '<span class="footer-recommendations-separator" aria-hidden="true">/</span>' : ''}<a href="${item.href}">${item.name}</a></li>`).join('')}</ul>
</nav>`;
}
