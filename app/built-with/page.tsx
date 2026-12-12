import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { HeroIllustration } from '@/components/design/Illustrations';
import { SydIcon } from '@/components/icons/SydIcon';
import { Footer } from '@/components/landing/Footer';
import { Nav } from '@/components/landing/Nav';
import { StaticPageBreadcrumb } from '@/components/seo/BreadcrumbListJsonLd';
import { AUTHOR, SITE_NAME, SITE_URL } from '@/lib/seo';
import '@/styles/illustrations.css';
import styles from './built-with.module.css';

const title = 'Built with Bernstein';
const description =
  'Four projects from Sip Your Drink. See how Bernstein helped refactor itself, where it helped build Hireex and RightLayout, and how to try a Patefona broadcast.';
const url = `${SITE_URL}/built-with`;
const image = `/api/og?title=${encodeURIComponent(title)}`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: url },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title,
    description,
    url,
    images: [{ url: image, width: 1200, height: 630, alt: title }],
  },
  twitter: { card: 'summary_large_image', title, description, images: [image] },
};

export const dynamic = 'force-static';

const projects = [
  {
    id: 'hireex',
    name: 'Hireex',
    href: 'https://hireex.ai/',
    icon: '/built-with/hireex.svg',
    body: 'Bernstein helped build early versions of this local job search workspace. You can run Hireex on its own.',
    source: 'https://github.com/sipyourdrink-ltd/hireex#built-with',
    label: 'Development note',
  },
  {
    id: 'rightlayout',
    name: 'GlyphShift',
    href: 'https://glyphshift.app/',
    icon: '/built-with/glyphshift.svg',
    body: 'Typed a word in the wrong keyboard layout? GlyphShift corrects it on your Mac. Its open-source predecessor, RightLayout, was built with Bernstein.',
    source: 'https://github.com/chernistry/RightLayout#readme',
    label: 'RightLayout source',
  },
  {
    id: 'patefona',
    name: 'Patefona',
    href: 'https://patefona.com/',
    icon: '/built-with/patefona.svg',
    body: (
      <>
        This literary radio station shares a five-track example you can schedule and verify
        with <code>bernstein-broadcast</code>. The live station uses its own scheduler.
      </>
    ),
    source: 'https://github.com/sipyourdrink-ltd/patefona#companion-manifests-for-bernstein-broadcast',
    label: 'Try the example',
  },
];

export default function BuiltWithPage() {
  return (
    <>
      <Nav />
      <main id="main" className={styles.page}>
        <header className={styles.intro}>
          <p className={styles.label}>From the studio</p>
          <h1>built with <em>Bernstein.</em></h1>
          <p className={styles.lede}>
            Four projects from one developer at <a href="https://sipyourdrink.ltd/">Sip Your Drink</a>.
            The first one might look familiar.
          </p>
        </header>

        <article id="bernstein" tabIndex={-1} className={styles.feature} aria-labelledby="self-title">
          <div>
            <p className={styles.label}>01 &nbsp; / &nbsp; Orchestration</p>
            <h2 id="self-title">Bernstein itself.</h2>
            <p>At 4,198 lines, Bernstein’s own <code>orchestrator.py</code> needed an orchestrator.</p>
            <p>
              Under {AUTHOR}’s direction, Bernstein coordinated 11 coding agents.
              On their first pass, they split the file into 15 subpackages.
            </p>
            <div className={styles.actions}>
              <Link href="/blog/module-decomposition" className={styles.source}>
                How the refactor worked <SydIcon name="arrow-right" size={16} />
              </Link>
              <a
                href="#bernstein"
                className={styles.loop}
                aria-label="What built Bernstein? Return to entry one"
              >
                <Image src="/built-with/badge.svg" unoptimized width={132} height={20} alt="built with Bernstein" />
                <SydIcon name="arrow-counter-clockwise" size={19} />
              </a>
            </div>
            <p className={styles.punchline} role="status">Yes, this Bernstein.</p>
          </div>
          <HeroIllustration
            className={styles.art}
            src="/illustrations/hatter.svg"
            width={1448}
            height={1086}
            alt="The Hatter pours tea in a circle and presses a key marked with a looping arrow."
          />
        </article>

        {projects.map((project, index) => (
          <article key={project.id} id={project.id} className={styles.entry} aria-labelledby={`${project.id}-title`}>
            <span aria-hidden="true" className={styles.label}>{String(index + 2).padStart(2, '0')}</span>
            <h2 id={`${project.id}-title`}>
              <a href={project.href}>
                <Image src={project.icon} unoptimized width={32} height={32} alt="" />
                {project.name}
              </a>
            </h2>
            <p>{project.body}</p>
            <a className={styles.source} href={project.source}>
              {project.label} <SydIcon name="arrow-up-right" size={16} />
            </a>
          </article>
        ))}

        <div className={styles.trail}>
          <p>All four projects share a maintainer, <a href="https://alexchernysh.com/">{AUTHOR}</a>.</p>
          <Link href="/#quick-install" className={styles.source}>
            Install Bernstein <SydIcon name="arrow-right" size={16} />
          </Link>
        </div>
      </main>
      <Footer />
      <StaticPageBreadcrumb name={title} slug="/built-with" />
    </>
  );
}
