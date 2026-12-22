import { RECOMMENDATIONS, recommendationBadge, recommendationCopy } from '@/lib/recommendations';

export function Recommendations() {
  const copy = recommendationCopy.en;

  return (
    <nav className="footer-recommendations" aria-labelledby="footer-recommendations-title">
      <h2 id="footer-recommendations-title">{copy.heading}</h2>
      <ul role="list">
        {RECOMMENDATIONS.map(item => (
          <li key={item.id}>
            <a href={item.href}>
              <picture>
                <source
                  media="(prefers-color-scheme: dark)"
                  srcSet={recommendationBadge(item.id, 'dark')}
                />
                <img
                  src={recommendationBadge(item.id, 'light')}
                  width={item.width}
                  height={20}
                  loading="lazy"
                  decoding="async"
                  alt={`${copy.label} ${item.name}`}
                />
              </picture>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
