import { sydIconSvg } from '../components/icons/syd-icons.ts';
import { PRESS_MENTIONS } from '../components/landing/social-proof-data.ts';
import { formatStars } from './format-stars.ts';
import { homeCopy } from './home-copy.ts';
import { SELECTABLE_CLI_NAMES, type HomeStats } from './home-facts.ts';
import { introCopy } from './intro-copy.ts';
import { introLinks, type TranslatedIntro } from './intro-locales.ts';

const labels = {
  ru: {
    verify: 'Проверка', ask: 'Спросить', preview: 'Только просмотр · без входа',
    stats: 'Проект на GitHub', star: 'Поставить звезду на GitHub', prs: 'Закрыто PR', contributors: 'Участники',
    install: 'Установка', cost: 'Сколько стоит запуск?', mentions: 'О Bernstein пишут',
    sources: 'Ответы по документации и коду', posts: 'Статей', examples: 'Например',
    radio: 'Почему Bernstein? · радио', listen: 'Слушать на Patefona',
  },
  'zh-hans': {
    verify: '核验', ask: '提问', preview: '只读 · 无需登录',
    stats: 'GitHub 项目数据', star: '在 GitHub 上加星', prs: '已关闭的 PR', contributors: '贡献者',
    install: '安装费用', cost: '运行费用是多少？', mentions: '相关报道',
    sources: '根据文档和源代码回答', posts: '文章数', examples: '例如',
    radio: '为什么叫 Bernstein？· 电台', listen: '在 Patefona 收听',
  },
  hi: {
    verify: 'जाँच', ask: 'पूछें', preview: 'केवल देखने के लिए · लॉगिन ज़रूरी नहीं',
    stats: 'GitHub पर प्रोजेक्ट', star: 'GitHub पर स्टार दें', prs: 'बंद हुए PR', contributors: 'योगदानकर्ता',
    install: 'स्थापना का खर्च', cost: 'चलाने में कितना खर्च आता है?', mentions: 'मीडिया में Bernstein',
    sources: 'दस्तावेज़ों और कोड से जवाब', posts: 'लेख', examples: 'उदाहरण',
    radio: 'Bernstein नाम क्यों? · रेडियो', listen: 'Patefona पर सुनें',
  },
} as const;
type Locale = TranslatedIntro['id'];

export function homeHeader(locale: TranslatedIntro, stars: number | null) {
  const { id, path } = locale;
  const copy = homeCopy[id];
  const intro = introCopy[id];
  const ui = labels[id];
  const navigation = (desktop: boolean) => `
    <nav class="${desktop ? 'nav-links' : 'nav-mobile-strip'}" aria-label="${copy.primaryNav}">
      <a href="${introLinks.demo}" hreflang="en">${intro.demo}</a>
      <a href="${introLinks.install}" hreflang="en">${intro.install}</a>
      <a href="https://mcp.bernstein.run/verify" hreflang="en" title="${copy.verify}">${ui.verify}</a>
      <a href="/built-with" hreflang="en">${copy.ecosystem}</a>
      <a href="${introLinks.docs}" hreflang="en">${intro.docs}</a>
      <a href="https://deepwiki.com/sipyourdrink-ltd/bernstein" hreflang="en" title="${copy.ask}">${ui.ask}</a>
      <a href="${introLinks.repo}"${desktop ? ' class="nav-github"' : ''}>
        ${desktop ? sydIconSvg('github-logo', 15) : ''}<span>GitHub</span>
        ${desktop ? `<span class="nav-gh-divider" aria-hidden="true"></span><span class="nav-gh-stars" data-stars>${formatStars(stars)}</span>` : ''}
      </a>
    </nav>`;
  return `<a href="#main" class="skip-to-content">${intro.skip}</a>
    <header class="nav-top">${navigation(false)}
      <div class="nav-inner"><a href="${path}" class="nav-logo"><img class="nav-mark" src="/brand/spines/favicon.svg" width="32" height="32" alt="">bernstein<span class="run">.run</span></a>${navigation(true)}</div>
    </header>`;
}

export function homeDemo(id: Locale) {
  return `<p class="v2-hero-demo"><a href="${introLinks.demo}" hreflang="en">${introCopy[id].demoLink} <span aria-hidden="true">↗</span></a><span>${labels[id].preview}</span></p>`;
}

export function homeEvidence(id: Locale, stats: HomeStats) {
  const copy = homeCopy[id];
  const ui = labels[id];
  const examples = ["what's a worktree slot?", 'how do i wire claude code?', 'what triggers a merge gate?'];
  const metric = (value: string, label: string, path?: string) => {
    const body = `<div class="v2-ms-n">${value}</div><div class="v2-ms-l">${label}</div>`;
    return path ? `<a class="v2-ms v2-ms-link" href="${introLinks.repo}${path}">${body}</a>` : `<div class="v2-ms">${body}</div>`;
  };
  return `<div class="v2-hero-ask">
    <div class="v2-docs-kicker"><div class="v2-docs-kicker-row"><span>${ui.sources}</span><span><span class="sep" aria-hidden="true">·</span>${ui.posts} ${stats.postCount}</span></div></div>
    <h2 id="ask" class="v2-ask-h">${copy.inquiryHeading}</h2>
    <div class="docs-bot docs-bot--hero">
      <div class="docs-bot-examples" data-questions hidden><span class="docs-bot-examples-label">${ui.examples}</span>
        ${examples.map(q => `<button class="docs-bot-example" type="button" lang="en">${q}</button>`).join('')}
      </div>
      <form action="/#ask" method="get" class="home-inquiry docs-bot-form">
        <label for="home-question" class="sr-only">${copy.inquiryLabel}</label>
        <input class="docs-bot-input" id="home-question" name="q" lang="en" dir="auto" required aria-describedby="inquiry-boundary" placeholder="${copy.inquiryPlaceholder}">
        <button class="docs-bot-submit" type="submit">${copy.inquirySubmit}</button>
      </form>
      <p class="docs-bot-hint" id="inquiry-boundary">${copy.inquiryBoundary}</p>
      <p class="docs-bot-hint" id="english-boundary">${copy.englishBoundary}</p>
    </div>
  </div>
  <aside class="v2-right-col" aria-label="${ui.stats}">
    <div class="v2-gh-wrap"><a class="v2-gh-row" href="${introLinks.repo}">
      <span class="v2-gh-left">${sydIconSvg('star-fill', 14, 'v2-gh-star')}${ui.star}</span>
      <span class="v2-gh-right"><span class="v2-gh-count" data-stars>${formatStars(stats.stars)}</span></span>
    </a></div>
    <div class="v2-mini-stats">
      ${metric(String(SELECTABLE_CLI_NAMES), copy.adapterNames)}
      ${metric(stats.closed_prs?.toLocaleString('en-US') ?? '–', ui.prs, '/pulls?q=is%3Apr+is%3Aclosed')}
      ${metric(stats.contributors?.toLocaleString('en-US') ?? '–', ui.contributors, '/graphs/contributors')}
      ${metric('~$0', ui.install)}
      <a class="v2-ms v2-ms-link v2-ms-cost" href="/cost" hreflang="en"><span class="v2-ms-n">/cost</span><span class="v2-ms-l">${ui.cost} →</span></a>
    </div>
    <details class="v2-project-details"><summary>${copy.factsHeading}</summary><ul>${copy.facts.map(fact => `<li>${fact}</li>`).join('')}</ul></details>
    <details class="v2-project-details v2-radio-details"><summary>${ui.radio}</summary><p>${copy.namesake} <a href="https://patefona.com/">${ui.listen} ↗</a></p></details>
  </aside>`;
}

export function homeMentions(id: Locale) {
  return `<section class="social-proof-strip" aria-labelledby="social-proof-mentions-label">
    <p id="social-proof-mentions-label" class="social-proof-strip__label">${labels[id].mentions}</p>
    <ul class="social-proof-strip__row" role="list" lang="en">${PRESS_MENTIONS.map(item =>
      `<li>${item.href ? `<a href="${item.href}" class="social-proof-strip__item">${item.label}</a>` : `<span class="social-proof-strip__item">${item.label}</span>`}</li>`
    ).join('')}</ul>
  </section>`;
}
