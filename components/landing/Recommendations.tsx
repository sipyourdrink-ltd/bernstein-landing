import { RECOMMENDATIONS, recommendationCopy } from '@/lib/recommendations';

export function Recommendations() {
  const copy = recommendationCopy.en;

  return (
    <nav className="footer-recommendations" aria-label={copy.label}>
      <span className="footer-recommendations-label">{copy.heading}</span>
      <ul role="list">
        {RECOMMENDATIONS.map((item, index) => (
          <li key={item.id}>
            {index > 0 && <span className="footer-recommendations-separator" aria-hidden="true">/</span>}
            <a href={item.href}>{item.name}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
