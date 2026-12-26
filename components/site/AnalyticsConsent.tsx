'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  allowStatistics, analyticsLocale, isAnalyticsOptedOut, isAnalyticsWebsiteId,
  stopStatistics, UMAMI_BEFORE_SEND, UMAMI_TRACKER_ID,
} from '@/lib/analytics/disable';

const copy = {
  en: {
    label: 'Browser statistics',
    off: 'Browser statistics are off.',
    allowed: 'Browser statistics are allowed for this page session.',
    unavailable: 'Browser statistics are unavailable.',
    allow: 'Allow',
    stop: 'Stop',
    privacy: 'Privacy',
  },
  ru: {
    label: 'Статистика браузера',
    off: 'Статистика браузера выключена.',
    allowed: 'Статистика разрешена на время текущего сеанса страницы.',
    unavailable: 'Статистика браузера недоступна.',
    allow: 'Разрешить',
    stop: 'Остановить',
    privacy: 'Конфиденциальность',
  },
  hi: {
    label: 'ब्राउज़र आँकड़े',
    off: 'ब्राउज़र आँकड़े बंद हैं।',
    allowed: 'इस पेज के मौजूदा सत्र के लिए ब्राउज़र आँकड़ों की अनुमति है।',
    unavailable: 'ब्राउज़र आँकड़े उपलब्ध नहीं हैं।',
    allow: 'अनुमति दें',
    stop: 'रोकें',
    privacy: 'गोपनीयता',
  },
  'zh-hans': {
    label: '浏览器统计',
    off: '浏览器统计已关闭。',
    allowed: '已允许在当前页面会话中收集浏览器统计。',
    unavailable: '浏览器统计不可用。',
    allow: '允许',
    stop: '停止',
    privacy: '隐私',
  },
} as const;

type Locale = ReturnType<typeof analyticsLocale>;
type Status = 'off' | 'allowed' | 'unavailable';

function StatisticsControl({ locale, websiteId }: { locale: Locale; websiteId: string }) {
  const text = copy[locale];
  const [status, setStatus] = useState<Status>('off');
  useEffect(() => {
    const onRestore = (event: PageTransitionEvent) => {
      if (event.persisted) setStatus('off');
    };
    const onStorage = () => {
      if (isAnalyticsOptedOut()) {
        stopStatistics(locale);
        setStatus('off');
      }
    };
    window.addEventListener('pageshow', onRestore);
    window.addEventListener('storage', onStorage);
    return () => {
      stopStatistics(locale);
      window.removeEventListener('pageshow', onRestore);
      window.removeEventListener('storage', onStorage);
    };
  }, [locale]);

  function stop() {
    stopStatistics(locale);
    setStatus('off');
  }

  function allow() {
    if (!allowStatistics(locale)) {
      setStatus('unavailable');
      return;
    }
    setStatus('allowed');

    if (document.getElementById(UMAMI_TRACKER_ID)) {
      if (!isAnalyticsOptedOut()) window.umami?.track();
      return;
    }

    const tracker = document.createElement('script');
    tracker.id = UMAMI_TRACKER_ID;
    tracker.src = 'https://analytics.bernstein.run/script.js';
    tracker.async = true;
    tracker.referrerPolicy = 'no-referrer';
    tracker.setAttribute('data-website-id', websiteId);
    tracker.setAttribute('data-domains', 'bernstein.run');
    tracker.setAttribute('data-do-not-track', 'true');
    tracker.setAttribute('data-exclude-hash', 'true');
    tracker.setAttribute('data-before-send', UMAMI_BEFORE_SEND);
    tracker.addEventListener('error', () => {
      tracker.remove();
    }, { once: true });
    document.body.append(tracker);
  }

  return (
    <section className="statistics-control" lang={locale === 'zh-hans' ? 'zh-Hans' : locale} aria-label={text.label}>
      <p role="status" id="statistics-status">{text[status]}</p>
      <button type="button" className="btn btn-secondary" aria-describedby="statistics-status" onClick={status === 'allowed' ? stop : allow}>
        {status === 'allowed' ? text.stop : text.allow}
      </button>
      <a href={locale === 'en' ? '/privacy' : '/' + locale + '/privacy'}>{text.privacy}</a>
    </section>
  );
}

export function AnalyticsConsent() {
  const locale = analyticsLocale(usePathname() ?? '/');
  const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
  if (!isAnalyticsWebsiteId(websiteId)) return null;
  return <StatisticsControl key={locale} locale={locale} websiteId={websiteId} />;
}
