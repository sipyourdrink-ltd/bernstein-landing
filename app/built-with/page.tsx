import type { Metadata } from 'next';
import type { ReactElement, ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { HeroIllustration } from '@/components/design/Illustrations';
import { SydIcon } from '@/components/icons/SydIcon';
import { Footer } from '@/components/landing/Footer';
import { Nav } from '@/components/landing/Nav';
import { StaticPageBreadcrumb } from '@/components/seo/BreadcrumbListJsonLd';
import { SITE_NAME, SITE_URL } from '@/lib/seo';
import '@/styles/illustrations.css';
import styles from './built-with.module.css';

const title = 'Ecosystem';
const description =
  'See how Bernstein helped develop Bernstein and Hireex. Explore a backup recovery drill with Yople and Roplu, Patefona’s scheduling example and the add-on catalog.';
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
  twitter: { card: 'summary_large_image', title, description, images: [{ url: image, alt: title }] },
};

export const dynamic = 'force-static';

type EntryProps = {
  id: string;
  number: string;
  name: string;
  href: string;
  icon?: string | ReactElement;
  source: string;
  label: string;
  children: ReactNode;
};

function Entry({ id, number, name, href, icon, source, label, children }: EntryProps) {
  return (
    <article id={id} className={styles.entry} aria-labelledby={`${id}-title`}>
      <span aria-hidden="true" className={styles.label}>{number}</span>
      <h3 id={`${id}-title`}>
        <a href={href}>
          {typeof icon === 'string'
            ? <Image src={icon} unoptimized width={32} height={32} alt="" />
            : icon ?? <SydIcon name="github-logo" size={32} />}
          {name}
        </a>
      </h3>
      <p>{children}</p>
      <a className={styles.source} href={source} aria-describedby={`${id}-title`}>
        {label} <SydIcon name="arrow-up-right" size={16} />
      </a>
    </article>
  );
}

const addons = 'https://github.com/sipyourdrink-ltd/bernstein-addons';
const addonsSource = `${addons}/blob/ef64926c70498092e9911cbaa079976c16c4e35d`;

const categories = [
  {
    id: 'built-with',
    name: 'Built with',
    entries: (
      <>
        <article id="bernstein" tabIndex={-1} className={styles.feature} aria-labelledby="self-title">
          <div>
            <p className={styles.label}>01 &nbsp; / &nbsp; Orchestration</p>
            <h3 id="self-title">Bernstein itself.</h3>
            <p>At 4,198 lines, Bernstein’s own <code>orchestrator.py</code> needed an orchestrator.</p>
            <p>
              Bernstein coordinated 11 coding agents.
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

        <Entry
          id="hireex"
          number="02"
          name="Hireex"
          href="https://hireex.ai/"
          icon="/built-with/hireex.svg"
          source="https://github.com/sipyourdrink-ltd/hireex/blob/11ac1bc2a065ca1f4bdda6f4d5bddd4c7760b712/README.md#built-with"
          label="Development note"
        >
          The Hireex team used Bernstein to build early versions of its local job search workspace.
          Bernstein is optional for development. You can run Hireex on its own.
        </Entry>
      </>
    ),
  },
  {
    id: 'works-with',
    name: 'Works with',
    entries: (
      <>
        <Entry
          id="yople"
          number="03"
          name="Yople"
          href="https://yople.org/"
          icon="/built-with/yople.svg"
          source="https://yople.org/workflows/disaster-recovery-drill"
          label="Open the workflow"
        >
          Start with a workflow from Yople. In a backup recovery drill, Bernstein coordinated
          five stages using Yople’s workflow as a guide.
        </Entry>
        <Entry
          id="roplu"
          number="04"
          name="Roplu"
          href="https://www.roplu.com/"
          icon="/built-with/roplu.svg"
          source="https://www.roplu.com/cloud-drill/"
          label="Read the case study"
        >
          Run agents on infrastructure you control. In the same drill, Roplu created temporary
          VMs on AWS, Google Cloud and Oracle Cloud and verified that each was removed.
        </Entry>
        <p className={styles.drill}>
          Which backup would you trust? <a href="https://demo.roplu.com/#cloud-drill">Replay the drill</a>{' '}
          in your browser. No cloud account required. The case describes one experiment with Bernstein 4.0.0.
        </p>
        <Entry
          id="patefona"
          number="05"
          name="Patefona"
          href="https://patefona.com/"
          icon="/built-with/patefona.svg"
          source="https://github.com/sipyourdrink-ltd/patefona/blob/bc2c7da9ffa477c307508209b9b9596e00a14178/README.md#companion-manifests-for-bernstein-broadcast"
          label="Try the example"
        >
          Use Patefona’s companion manifests with <code>bernstein-broadcast</code> to compile and
          verify a deterministic radio schedule. The separate{' '}
          <a href={`${addonsSource}/plugins/broadcast/README.md#command-line`}>
            <code>attest</code> and <code>verify-receipt</code> commands
          </a>{' '}
          sign and check a day’s receipt. The live station uses its own scheduler.
        </Entry>
      </>
    ),
  },
  {
    id: 'plugins',
    name: 'Plugins & add-ons',
    entries: (
      <Entry
        id="bernstein-addons"
        number="06"
        name="bernstein-addons"
        href={addons}
        source={`${addonsSource}/README.md#bernstein-addons`}
        label="Browse the packages"
      >
        Find Python packages for reviewer roles, team workflows, run evidence, domain checks,
        merge queue monitoring and broadcast schedules. Each package has its own version and
        installation requirements.
      </Entry>
    ),
  },
  {
    id: 'org-kit',
    name: 'From the Bernstein Org Kit',
    entries: (
      <p className={styles.drill}>
        Yople is an open library of workflows for people and AI agents.
        It adapts the Bernstein Org Kit workflow collection for independent use.{' '}
        <a href="https://yople.org/attribution">License and credits</a>.
      </p>
    ),
  },
];

export default function EcosystemPage() {
  return (
    <>
      <Nav />
      <main id="main" className={styles.page}>
        <header className={styles.intro}>
          <p className={styles.label}>From the studio</p>
          <h1>{title}</h1>
          <p className={styles.lede}>
            See how <a href="https://sipyourdrink.ltd/">Sip Your Drink</a> developed software with
            Bernstein. Start with a Yople workflow, run agents with Roplu, try Patefona’s radio
            scheduling example or browse the add-ons.
          </p>
          <nav className={styles.jumps} aria-label="Ecosystem sections">
            {categories.map(({ id, name }) => (
              <a key={id} href={`#${id}`} className={styles.source}>
                {name} <SydIcon name="arrow-down" size={16} />
              </a>
            ))}
          </nav>
        </header>

        {categories.map(({ id, name, entries }) => (
          <section key={id} className={styles.category} aria-labelledby={id}>
            <h2 id={id} tabIndex={-1}>{name}</h2>
            {entries}
          </section>
        ))}

        <div className={styles.trail}>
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
