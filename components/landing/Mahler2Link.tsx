import { mahler2 } from '@/lib/mahler2';

export function Mahler2Link() {
  const item = mahler2('en');
  if (!item) return null;
  return <p id="mahler2" className="v2-sister"><a href={item.href}>
    <svg className="v2-sister-mark" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false"><path d="M10 25V7l8 8 9-12v18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round"/><ellipse cx="6.5" cy="25" rx="5" ry="3.6" transform="rotate(-22 6.5 25)"/><ellipse cx="23.5" cy="21" rx="5" ry="3.6" transform="rotate(-22 23.5 21)"/></svg>
    <span className="v2-sister-words"><span className="v2-sister-ask">{item.question} <span className="v2-sister-go"><span className="v2-sister-name">{item.state === 'released' ? item.download : item.see}</span> <span aria-hidden="true">↗</span></span></span><span className="v2-sister-fact">{item.state === 'expected' ? <>{item.free} · {item.expected} <time dateTime={item.date}>{item.dateLabel}</time></> : item.released}</span></span>
  </a></p>;
}
