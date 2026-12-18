'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { withUtm } from '@/lib/utm';
import Image from 'next/image';
import { SydIcon } from '@/components/icons/SydIcon';
import { formatStars } from '@/lib/format-stars';

/* Both layouts expose the same links and order, even before hydration. */
function NavigationLinks({ surface, stars }: {
  surface: 'mobile' | 'desktop';
  stars?: number | null;
}) {
  const pathname = usePathname();
  const desktop = surface === 'desktop';
  const currentPage = (href: string) => pathname === href
    ? { className: 'nav-active', 'aria-current': 'page' as const }
    : {};

  return (
    <>
      <a
        href="https://demo.bernstein.run/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open the live web UI demo"
      >
        Demo
      </a>
      <a href="/cli-quickstart" {...currentPage('/cli-quickstart')}>Install</a>
      <a
        href="https://mcp.bernstein.run/verify"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Verify a run receipt"
      >
        Verify
      </a>
      <a href="/built-with" {...currentPage('/built-with')}>Ecosystem</a>
      <a href="https://docs.bernstein.run/" target="_blank" rel="noopener noreferrer">
        Docs
      </a>
      <a
        href="https://deepwiki.com/sipyourdrink-ltd/bernstein"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Ask the docs"
      >
        Ask
      </a>
      <a
        href={withUtm('https://github.com/sipyourdrink-ltd/bernstein', {
          source: 'bernstein.run',
          medium: 'outbound-link',
          campaign: `nav-${surface}`,
        })}
        className={desktop ? 'nav-github' : undefined}
        target="_blank"
        rel="noopener noreferrer"
      >
        {desktop && <SydIcon name="github-logo" size={15} style={{ verticalAlign: 0 }} />}
        <span>GitHub</span>
        {stars != null && stars > 0 && (
          <>
            <span className="nav-gh-divider" aria-hidden="true" />
            <span className="nav-gh-stars">{formatStars(stars)}</span>
          </>
        )}
      </a>
    </>
  );
}

export function Nav({ languages }: { languages?: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const [stars, setStars] = useState<number | null>(null);

  /* Nav background transition on scroll */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Fetch GitHub star count */
  useEffect(() => {
    let cancelled = false;
    fetch('/api/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (typeof data.stars === 'number' && data.stars > 0) setStars(data.stars);
      })
      .catch(() => {
        /* silent - leave button unchanged */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <a href="#main" className="skip-to-content">
        Skip to main content
      </a>

      <header className={scrolled ? 'nav-scrolled' : 'nav-top'}>
        <nav className="nav-mobile-strip" aria-label="Quick links">
          <NavigationLinks surface="mobile" />
        </nav>
        <div className="nav-inner">
          <a href="/" className="nav-logo" aria-label="bernstein.run home">
            <Image className="nav-mark" src="/brand/spines/favicon.svg" alt="" width={32} height={32} />
            bernstein<span className="run">.run</span>
          </a>
          <nav className="nav-links" aria-label="Primary">
            <NavigationLinks surface="desktop" stars={stars} />
          </nav>
          {languages}
        </div>
      </header>
    </>
  );
}
