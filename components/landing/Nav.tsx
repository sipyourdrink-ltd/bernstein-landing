'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { withUtm } from '@/lib/utm';
import Image from 'next/image';
import { SydIcon } from '@/components/icons/SydIcon';
import { formatStars } from '@/lib/format-stars';
import { HanukkahNavDecor } from '@/components/seasonal/HanukkahDecor';

/* Primary nav is one entry point per job: Install, Demo, Verify, Plugins,
   Docs, Ask, plus GitHub. Demo opens the read-only web UI at
   demo.bernstein.run. Everything else (how it works, cost, blog, the code-map
   shortcuts, the LinkedIn profile) lives in the footer or inline in page
   copy instead - see Footer.tsx. There is no on-page scroll-spy anymore:
   none of the five entries point at a same-page anchor, so the previous
   IntersectionObserver wiring for `#how` was removed along with the nav
   link that used it. */

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [stars, setStars] = useState<number | null>(null);
  const pathname = usePathname();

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
        {/* Mobile-only quick-links strip - its own row above the logo line so
            it gets full viewport width and never collides with the logo or
            anything else. Hidden ≥769 px via CSS. No hamburger: the five
            links here ARE the mobile nav, mirroring the desktop list below. */}
        <nav className="nav-mobile-strip" aria-label="Quick links">
          <a
            href="/cli-quickstart"
            className={pathname?.startsWith('/cli-quickstart') ? 'nav-active' : undefined}
          >
            Install
          </a>
          <a
            href="https://demo.bernstein.run/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open the live web UI demo"
          >
            Demo
          </a>
          <a
            href="https://mcp.bernstein.run/verify"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Verify a run receipt"
          >
            Verify
          </a>
          <a
            href={withUtm('https://github.com/sipyourdrink-ltd/bernstein-addons', {
              source: 'bernstein.run',
              medium: 'outbound-link',
              campaign: 'nav-mobile-plugins',
            })}
            target="_blank"
            rel="noopener noreferrer"
          >
            Plugins
          </a>
          <a
            href="https://docs.bernstein.run/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Docs
          </a>
          <a
            href="https://deepwiki.com/sipyourdrink-ltd/bernstein"
            target="_blank"
            rel="noopener noreferrer"
          >
            Ask
          </a>
          <a
            href={withUtm('https://github.com/sipyourdrink-ltd/bernstein', {
              source: 'bernstein.run',
              medium: 'outbound-link',
              campaign: 'nav-mobile',
            })}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </nav>
        <div className="nav-inner">
          <a href="/" className="nav-logo" aria-label="bernstein.run home">
            <Image className="nav-mark" src="/brand/spines/favicon.svg" alt="" width={32} height={32} />
            bernstein<span className="run">.run</span>
          </a>
          <nav className="nav-links" aria-label="Primary">
            <a
              href="/cli-quickstart"
              className={pathname?.startsWith('/cli-quickstart') ? 'nav-active' : undefined}
            >
              Install
            </a>
            <a
              href="https://demo.bernstein.run/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open the live web UI demo"
            >
              Demo
            </a>
            <a
              href="https://mcp.bernstein.run/verify"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Verify a run receipt"
            >
              Verify
            </a>
            <a
              href={withUtm('https://github.com/sipyourdrink-ltd/bernstein-addons', {
                source: 'bernstein.run',
                medium: 'outbound-link',
                campaign: 'nav-desktop-plugins',
              })}
              target="_blank"
              rel="noopener noreferrer"
            >
              Plugins
            </a>
            <a
              href="https://docs.bernstein.run/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Docs
            </a>
            <a
              href="https://deepwiki.com/sipyourdrink-ltd/bernstein"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ask
            </a>
            <a
              href={withUtm('https://github.com/sipyourdrink-ltd/bernstein', {
                source: 'bernstein.run',
                medium: 'outbound-link',
                campaign: 'nav-desktop',
              })}
              className="nav-github"
              target="_blank"
              rel="noopener noreferrer"
            >
              <SydIcon name="github-logo" size={15} style={{ verticalAlign: 0 }} />
              <span>GitHub</span>
              {stars !== null && stars > 0 ? (
                <>
                  <span className="nav-gh-divider" aria-hidden="true" />
                  <span className="nav-gh-stars">{formatStars(stars)}</span>
                </>
              ) : null}
            </a>
          </nav>
        </div>
        <HanukkahNavDecor />
      </header>
    </>
  );
}
