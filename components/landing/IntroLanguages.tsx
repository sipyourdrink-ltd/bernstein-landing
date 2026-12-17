import { introLanguages } from '@/lib/intro-locales';

export function IntroLanguages() {
  return (
    <nav aria-label="Page language" className="home-language-links">
      {introLanguages.map(language => (
        <a key={language.id} href={language.path} lang={language.lang} hrefLang={language.lang}
          aria-current={language.id === 'en' ? 'page' : undefined}>{language.name}</a>
      ))}
    </nav>
  );
}
