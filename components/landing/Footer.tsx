'use client';

import { withUtm } from '@/lib/utm';
import { SydIcon } from '@/components/icons/SydIcon';
import { PageSeal } from './PageSeal';
import { Recommendations } from './Recommendations';
import sharedLegal from '@/data/shared-legal.json';
import ecosystem from '@/data/ecosystem.json';
import { mahler2 } from '@/lib/mahler2';
import { CONTRIBUTING_URL } from './beta-notice-data';

const { credit, links } = sharedLegal.footer;
const footerCredit = credit.locales.en;
// Render the site's shared links once, alongside the other legal destinations.
const quietLinks = links.bySite['bernstein.run'] ?? links.default;
const { privacy, terms, ...otherLinks } = Object.fromEntries(quietLinks.map(item => [item.key, item]));

export function Footer() {
  return (
    <footer>
      <div className="footer-inner">
        <div className="footer-brand">
          <span className="footer-logo">bernstein<span>.run</span></span>
          <p className="footer-tagline">An open-source governance layer for AI agents, verifiable offline</p>
        </div>
        <div className="footer-links">
          <nav className="footer-col" aria-labelledby="footer-start">
            <h2 id="footer-start">Start</h2>
            <a href="https://demo.bernstein.run/" target="_blank" rel="noopener noreferrer">Demo</a>
            <a href="/cli-quickstart">Install</a>
            <a href="/#how">How it works</a>
            <a href="/built-with">Ecosystem</a>
            <a href="https://pypi.org/project/bernstein/">PyPI</a>
          </nav>
          <nav className="footer-col" aria-labelledby="footer-use">
            <h2 id="footer-use">Use &amp; verify</h2>
            <a href="https://docs.bernstein.run/">Docs</a>
            <a href="/#ask">Ask the docs</a>
            <a href="https://mcp.bernstein.run/verify" target="_blank" rel="noopener noreferrer">Verify a run receipt</a>
            <a href="https://github.com/sipyourdrink-ltd/bernstein-addons">Plugins &amp; add-ons</a>
            <a href="/compare">Compare adapters</a>
            <a href="/benchmarks">Benchmarks</a>
            <a href="/cost">Cost calculator</a>
            <a href="https://deepwiki.com/sipyourdrink-ltd/bernstein" target="_blank" rel="noopener noreferrer">DeepWiki</a>
          </nav>
          <nav className="footer-col" aria-labelledby="footer-community">
            <h2 id="footer-community">Community</h2>
            <a
              href={withUtm('https://github.com/sipyourdrink-ltd/bernstein', {
                source: 'bernstein.run',
                medium: 'outbound-link',
                campaign: 'footer-product',
              })}
            >
              GitHub
            </a>
            <a
              href={withUtm('https://github.com/sipyourdrink-ltd/bernstein/discussions', {
                source: 'bernstein.run',
                medium: 'outbound-link',
                campaign: 'footer-discussions',
              })}
            >
              GitHub Discussions
            </a>
            <a href="/blog">Blog</a>
            <a href="/rss.xml" className="rss-subscribe-link">
              <span className="rss-subscribe-link__icon" aria-hidden="true">
                <SydIcon name="rss" size={12} style={{ verticalAlign: 0 }} />
              </span>
              RSS
            </a>
            <a href="https://www.linkedin.com/company/bernstein-run/">LinkedIn</a>
            <a href="/sponsors">Sponsors</a>
            <a href="https://star-history.com/#sipyourdrink-ltd/bernstein">Star history</a>
            <p className="footer-support">
              Bernstein is beta software maintained by one person.{' '}
              <a href={CONTRIBUTING_URL}>Contribute code</a> or{' '}
              <a href="https://bernstein.run/sponsors">sponsor the project</a>.
            </p>
          </nav>
          <nav className="footer-col" aria-labelledby="footer-legal">
            <h2 id="footer-legal">Legal &amp; contact</h2>
            <a href="/about">About</a>
            <a href="/.well-known/security.txt">Security</a>
            <a href="https://www.apache.org/licenses/LICENSE-2.0">Apache 2.0</a>
            <a href={privacy.href}>{privacy.label}</a>
            <a href={terms.href}>{terms.label}</a>
            <a href="/third-party-notices">Third-party notices</a>
            <a href="mailto:forte@bernstein.run">forte@<wbr />bernstein.run</a>
            {Object.values(otherLinks).map(item => (
              <a key={item.key} href={item.href}>{item.label}</a>
            ))}
          </nav>
        </div>
        <Recommendations />
        <nav className="footer-files" aria-label="Machine-readable files">
          <a href="/llms.txt" className="footer-llms-link">llms.txt</a>
          <a href="/llms-full.txt">llms-full.txt</a>
          <a href="/ai.txt">ai.txt</a>
          <a href="/sitemap.xml">Sitemap</a>
          <a href="/humans.txt">Humans</a>
        </nav>
        <nav className="footer-files footer-ecosystem" aria-label="Ecosystem">
          {ecosystem.filter(item => item.id !== 'bernstein').map(item => (
            <a key={item.id} href={item.href}>{item.label}</a>
          ))}
          {mahler2('en') && <a href={mahler2('en')!.pageUrl}>Mahler2</a>}
        </nav>
        <div className="footer-bottom">
          <PageSeal />
          <p>
            {footerCredit.prefix}, Alex Chernysh (<a href={credit.href} rel="me author">{credit.label}</a>).
            {' '}{footerCredit.suffix}
            {' · '}
            <a href="https://github.com/chernistry" rel="me author">GitHub @chernistry</a>
            {' · '}
            <a href="https://x.com/alex_chernysh" target="_blank" rel="noopener me author">X @alex_chernysh</a>
          </p>
          <p>Named for Leonard Bernstein. Apache 2.0.</p>
        </div>
      </div>
    </footer>
  );
}

