import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import sharedLegal from '@/data/shared-legal.json';
import { Nav } from '@/components/landing/Nav';
import { Footer } from '@/components/landing/Footer';

export type PrivacyLocale = 'en' | 'ru' | 'hi' | 'zh-Hans';
const origin = 'https://bernstein.run';
const paths: Record<PrivacyLocale, string> = {
  en: '/privacy', ru: '/ru/privacy', hi: '/hi/privacy', 'zh-Hans': '/zh-hans/privacy',
};
const names: Record<PrivacyLocale, string> = {
  en: 'English', ru: 'Русский', hi: 'हिन्दी', 'zh-Hans': '简体中文',
};
const doc = sharedLegal.privacy;
function localeData(locale: PrivacyLocale): typeof doc.locales.en {
  return (doc.locales as Record<string, typeof doc.locales.en>)[locale];
}
export function PrivacyLanguages({ locale }: { locale: PrivacyLocale }) {
  return <nav aria-label="Language / Язык / भाषा / 语言">
    {(Object.keys(paths) as PrivacyLocale[]).map(key =>
      <span key={key}><a href={paths[key]} hrefLang={key} lang={key} aria-current={key === locale ? 'page' : undefined}>{names[key]}</a>{' '}</span>)}
  </nav>;
}
export function privacyMetadata(locale: PrivacyLocale): Metadata {
  const loc = localeData(locale);
  const languages = Object.fromEntries(Object.entries(paths).map(([key, path]) => [key, origin + path]));
  return { title: loc.title, description: loc.summary,
    alternates: { canonical: origin + paths[locale], languages: { ...languages, 'x-default': origin + paths.en } },
    robots: { index: true, follow: true } };
}
function withContact(text: string): ReactNode {
  return text.split(/(forte@bernstein\.run)/g).map((part, i) =>
    part === 'forte@bernstein.run' ? <a key={i} href="mailto:forte@bernstein.run">{part}</a> : part);
}
export function TranslatedPrivacy({ locale }: { locale: Exclude<PrivacyLocale, 'en'> }) {
  const loc = localeData(locale);
  return <>
    <Nav />
    <main id="main" className="blog-post-layout" lang={locale}>
      <article className="blog-post">
        <header className="blog-post-header">
          <h1>{loc.title}</h1>
          <p className="blog-post-meta"><time dateTime={doc.updatedAt}>{loc.updatedLabel}</time></p>
          <p>{loc.summary}</p>
          <PrivacyLanguages locale={locale} />
        </header>
        <div className="prose">
          {loc.sections.map(section => <section id={section.id} key={section.id}>
            <h2>{section.heading}</h2>
            {section.paragraphs.map((p, i) => <p key={i}>{withContact(p)}</p>)}
            {'bullets' in section && section.bullets && <ul>{section.bullets.map((b, i) => <li key={i}>{withContact(b)}</li>)}</ul>}
          </section>)}
        </div>
      </article>
    </main>
    <Footer />
  </>;
}
