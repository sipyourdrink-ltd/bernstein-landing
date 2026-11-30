import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Nav } from '@/components/landing/Nav';
import { Footer } from '@/components/landing/Footer';
import { StaticPageBreadcrumb } from '@/components/seo/BreadcrumbListJsonLd';
import sharedLegal from '@/data/shared-legal.json';

const SITE_URL = 'https://bernstein.run';
const doc = sharedLegal.terms;
const loc = doc.locales.en;

export const metadata: Metadata = {
  title: 'Terms',
  description: loc.summary,
  alternates: { canonical: `${SITE_URL}/terms` },
  robots: { index: true, follow: true },
};

function renderWithMailto(text: string): ReactNode {
  const parts = text.split(/(forte@bernstein\.run)/g);
  if (parts.length === 1) return text;
  return parts.map((part, idx) =>
    part === 'forte@bernstein.run' ? (
      <a key={idx} href="mailto:forte@bernstein.run">
        forte@bernstein.run
      </a>
    ) : (
      part
    ),
  );
}

export default function TermsPage() {
  return (
    <>
      <Nav />
      <main id="main" className="blog-post-layout">
        <article className="blog-post">
          <header className="blog-post-header">
            <h1>{loc.title}</h1>
            <p className="blog-post-meta">
              <time dateTime={doc.updatedAt}>{loc.updatedLabel}</time>
            </p>
          </header>

          <div className="prose">
            {loc.sections.map((sec) => (
              <section key={sec.id} id={sec.id}>
                <h2>{sec.heading}</h2>
                {sec.paragraphs?.map((p, i) => (
                  <p key={i}>{renderWithMailto(p)}</p>
                ))}
                {'bullets' in sec && Array.isArray(sec.bullets) && sec.bullets.length > 0 ? (
                  <ul>
                    {sec.bullets.map((b, j) => (
                      <li key={j}>{renderWithMailto(b)}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>
        </article>
      </main>
      <Footer />
      <StaticPageBreadcrumb name="Terms" slug="/terms" />
    </>
  );
}
