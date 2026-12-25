import data from '../data/mahler2.json' with { type: 'json' };

export type MahlerLocale = 'en' | 'ru' | 'zh-hans' | 'hi';
type Config = { state: string; expectedDate: string; pageUrl: string; downloadUrl: string };

const copy = {
  en: { question: 'chatgpt and claude on one mac?', see: 'see Mahler2', download: 'download Mahler2', free: 'free app', expected: 'release expected by', released: 'free download · apple silicon, macos 15 or later' },
  ru: { question: 'ChatGPT и Claude на одном Mac?', see: 'посмотреть Mahler2', download: 'скачать Mahler2', free: 'бесплатное приложение', expected: 'выход ожидается до', released: 'бесплатная загрузка · Apple silicon, macOS 15 или новее' },
  'zh-hans': { question: '在一台 Mac 上使用 ChatGPT 和 Claude？', see: '了解 Mahler2', download: '下载 Mahler2', free: '免费应用', expected: '预计发布日期不晚于', released: '免费下载 · Apple 芯片，macOS 15 或更新版本' },
  hi: { question: 'एक Mac पर ChatGPT और Claude?', see: 'Mahler2 देखें', download: 'Mahler2 डाउनलोड करें', free: 'मुफ़्त ऐप', expected: 'रिलीज़ की अपेक्षित तारीख', released: 'मुफ़्त डाउनलोड · Apple silicon, macOS 15 या नया' },
} as const;

/** Incomplete release settings fail closed; a download must be explicitly set. */
export function mahler2(locale: MahlerLocale, config: Config = data) {
  if (config.state === 'hidden') return null;
  if (config.state !== 'expected' && config.state !== 'released') return null;
  if (config.state === 'released' && !/^https:\/\/[^\s]+$/.test(config.downloadUrl)) return null;
  if (!/^https:\/\/[^\s]+$/.test(config.pageUrl)) return null;
  if (config.state === 'expected' && !/^\d{4}-\d{2}-\d{2}$/.test(config.expectedDate)) return null;
  const date = new Date(`${config.expectedDate}T00:00:00Z`);
  if (config.state === 'expected' && (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== config.expectedDate)) return null;
  const text = copy[locale];
  return { ...text, state: config.state, pageUrl: config.pageUrl,
    href: config.state === 'released' ? config.downloadUrl : config.pageUrl,
    date: config.expectedDate,
    dateLabel: config.state === 'expected' ? new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date).replace(/ (?=\d{4}(?:\D|$))/, '\u00a0') : '' };
}
