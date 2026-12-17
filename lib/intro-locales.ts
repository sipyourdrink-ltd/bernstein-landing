export const INTRO_ORIGIN = 'https://bernstein.run';

export const introLanguages = [
  { id: 'en', lang: 'en', path: '/', name: 'English', og: 'en_US' },
  { id: 'ru', lang: 'ru', path: '/ru', name: 'Русский', og: 'ru_RU' },
  { id: 'zh-hans', lang: 'zh-Hans', path: '/zh-hans', name: '简体中文', og: 'zh_CN' },
  { id: 'hi', lang: 'hi', path: '/hi', name: 'हिन्दी', og: 'hi_IN' },
] as const;

export type IntroLanguage = (typeof introLanguages)[number];
export type TranslatedIntro = Exclude<IntroLanguage, { id: 'en' }>;

export const introAlternates: Record<string, string> = Object.fromEntries([
  ...introLanguages.map(({ lang, path }) => [lang, path === '/' ? INTRO_ORIGIN : INTRO_ORIGIN + path]),
  ['x-default', INTRO_ORIGIN],
]);

export const introLinks = {
  install: '/cli-quickstart',
  demo: 'https://demo.bernstein.run/',
  docs: 'https://docs.bernstein.run/',
  catalog: 'https://docs.bernstein.run/en/latest/adapters/ADAPTER_GUIDE/',
  repo: 'https://github.com/sipyourdrink-ltd/bernstein',
  privacy: '/privacy',
} as const;

export const introCommands = ['pipx install bernstein', 'bernstein init'] as const;
