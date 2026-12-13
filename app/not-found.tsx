import type { Metadata } from 'next';
import { Nav } from '@/components/landing/Nav';
import { Footer } from '@/components/landing/Footer';
import sharedLegal from '@/data/shared-legal.json';

export const metadata: Metadata = {
  alternates: { canonical: null },
};

const copy = sharedLegal.notFound.locales.en;
const { art } = sharedLegal.notFound;

export default function NotFound() {
  return (
    <>
      <Nav />
      <div className="not-found">
        <svg
          width={152}
          height={152}
          viewBox={art.viewBox}
          fill="none"
          aria-hidden="true"
          focusable="false"
          style={{ margin: '0 auto 1.5rem', display: 'block', opacity: 0.85 }}
        >
          <path d={art.serpent} fill="currentColor" fillRule="evenodd" />
          <path d={art.head} fill="currentColor" fillRule="evenodd" />
          <path d={art.boulder} fill="currentColor" fillOpacity={0.07} stroke="currentColor" strokeWidth={3.2} strokeLinejoin="round" />
          <path d={art.facets} stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          <path d={art.figure} fill="currentColor" />
          <circle cx={art.headCircle.cx} cy={art.headCircle.cy} r={art.headCircle.r} fill="currentColor" />
        </svg>
        <h1>
          {copy.statement} <em>{copy.question}</em>
        </h1>
        <p>
          The orchestrator can&apos;t route to it. Pick a destination below.
        </p>
        <a href="/" className="btn btn-primary">{copy.home}</a>
      </div>
      <Footer />
    </>
  );
}
