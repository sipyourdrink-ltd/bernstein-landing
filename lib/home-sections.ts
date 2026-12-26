import { recommendationsHtml } from './recommendations.ts';
import { homeCopy } from './home-copy.ts';
import { mahler2 } from './mahler2.ts';
import { introCopy } from './intro-copy.ts';
import { introLanguages, type TranslatedIntro } from './intro-locales.ts';
import { WEBUI_SCREENS, WEBUI_SCREEN_SIZE, webUiScreenSrc, webUiScreenSrcSet } from '../components/landing/webui-screens-data.ts';
import ecosystem from '../data/ecosystem.json' with { type: 'json' };
import capture from '../data/webui-screens.json' with { type: 'json' };
import { cuts, alice, queen, swings, lifts, tilts } from '../components/landing/run-scene-data.ts';

/** getFeaturedPosts supplies all metadata; small unit fixtures need only a title. */
export type FeaturedPost = {
  slug: string;
  fm: { title: string; date?: string; description?: string; cover?: string; coverAlt?: string };
  readingMinutes?: number;
};

const sectionCopy = {
  ru: {
    captured: 'снимок', enlarge: 'увеличить', zoom: 'Масштаб', fit: 'Вписать',
    zoomLabel: 'Увеличить скриншот', fitLabel: 'Вписать скриншот в экран',
    runPlay: 'Повтор анимации', runStop: 'Стоп · остановить анимацию', runPlayText: 'повтор', runStopText: 'стоп',
    blogTitle: 'статьи,', blogEmphasis: 'отобранные вручную.', minutes: 'мин чтения',
    auditKicker: 'проверяемые записи', terminal: 'Пример вывода команды bernstein audit verify',
    footerTagline: 'Открытый слой управления ИИ-агентами с проверкой без сети.',
    groups: ['Старт', 'Работа и проверка', 'Сообщество', 'Правовая информация и контакты'],
    links: ['Как это работает', 'Плагины и дополнения', 'Сравнить адаптеры', 'Измерения', 'Калькулятор расходов', 'Обсуждения GitHub', 'Блог', 'Спонсоры', 'История звёзд', 'О проекте', 'Безопасность'],
  },
  'zh-hans': {
    captured: '截图日期', enlarge: '放大', zoom: '放大', fit: '适应屏幕',
    zoomLabel: '放大截图', fitLabel: '将截图缩放至屏幕大小',
    runPlay: '循环播放动画', runStop: '停止动画', runPlayText: '循环', runStopText: '停止',
    blogTitle: '人工精选的', blogEmphasis: '文章。', minutes: '分钟阅读',
    auditKicker: '可核验的记录', terminal: 'bernstein audit verify 命令的输出示例',
    footerTagline: '面向 AI 智能体的开源治理层，可离线核验。',
    groups: ['开始', '使用与核验', '社区', '法律与联系'],
    links: ['工作原理', '插件与扩展', '比较适配器', '基准测试', '费用计算器', 'GitHub 讨论', '博客', '赞助者', '星标历史', '关于', '安全'],
  },
  hi: {
    captured: 'स्क्रीनशॉट की तारीख', enlarge: 'बड़ा करें', zoom: 'बड़ा करें', fit: 'स्क्रीन में समाएँ',
    zoomLabel: 'स्क्रीनशॉट बड़ा करें', fitLabel: 'स्क्रीनशॉट को स्क्रीन के आकार में दिखाएँ',
    runPlay: 'एनीमेशन दोहराएँ', runStop: 'एनीमेशन रोकें', runPlayText: 'दोहराएँ', runStopText: 'रोकें',
    blogTitle: 'चुने हुए', blogEmphasis: 'लेख।', minutes: 'मिनट पढ़ने में',
    auditKicker: 'जाँचे जा सकने वाले रिकॉर्ड', terminal: 'bernstein audit verify कमांड के आउटपुट का उदाहरण',
    footerTagline: 'AI एजेंटों के लिए ओपन-सोर्स संचालन व्यवस्था, जिसकी जाँच ऑफ़लाइन की जा सकती है।',
    groups: ['शुरू करें', 'उपयोग और सत्यापन', 'समुदाय', 'कानूनी जानकारी और संपर्क'],
    links: ['यह कैसे काम करता है', 'प्लगइन और ऐड-ऑन', 'अडैप्टर की तुलना', 'बेंचमार्क', 'खर्च कैलकुलेटर', 'GitHub पर चर्चा', 'ब्लॉग', 'प्रायोजक', 'स्टार का इतिहास', 'परिचय', 'सुरक्षा'],
  },
} as const;

// The same illustrative audit artifact as the English AuditLogEvidence component.
// Original command output is code, not a claim about a visitor's current run.
const auditEvents = [
  ['17:42:01', 'manager.plan', 'c-ok', 'cb84a1…', '13 tasks · est $4.20'],
  ['17:42:18', 'scheduler.spawn', 'c-ok', '3e09f7…', 't-001 → backend (sonnet)'],
  ['17:42:18', 'scheduler.spawn', 'c-ok', '81c2dd…', 't-002 → backend (sonnet)'],
  ['17:42:19', 'scheduler.spawn', 'c-ok', 'b50af8…', 't-003 → qa      (opus)'],
  ['17:55:11', 'janitor.verify', 'c-ok', 'd014a3…', 't-005 docs · pytest 84/84 · ruff 0'],
  ['17:55:14', 'manager.merge', 'c-ok', 'ee7c12…', 't-005 → main · 4 files · clean'],
  ['18:02:14', 'janitor.fail', 'c-bad', '9aa10b…', 't-003 qa · pytest collect err · 3/3 retries'],
  ['18:02:30', 'scheduler.route', 'c-warn', '71b4cc…', 't-003 opus → sonnet · awaiting op'],
  ['18:09:14', 'scheduler.pause', 'c-warn', '4d2e09…', 'conflict · t-001 ↔ t-007 · src/auth/refresh.py'],
] as const;

function escape(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function link(href: string, label: string, className = ''): string {
  return `<a href="${escape(href)}"${href.startsWith('#') ? '' : ' hreflang="en"'}${className ? ` class="${className}"` : ''}>${escape(label)}</a>`;
}

function cover(post: FeaturedPost): string {
  if (post.fm.cover && post.fm.coverAlt && /^\/blog\/covers\/[a-z0-9-]+\.png$/.test(post.fm.cover)) {
    return `<img class="v2-blog-pick-cover" src="${escape(post.fm.cover)}" alt="" width="1200" height="630" loading="lazy" decoding="async">`;
  }
  return `<div class="v2-blog-pick-cover v2-blog-pick-plate" aria-hidden="true"><svg viewBox="0 0 1200 630" width="1200" height="630" preserveAspectRatio="xMidYMid slice" class="v2-blog-pick-plate-svg"><path d="M120 150 H360 L600 315 H1080"></path><path d="M120 260 H360 L600 315 H1080"></path><path d="M120 370 H360 L600 315 H1080"></path><path d="M120 480 H360 L600 315 H1080"></path><circle cx="600" cy="315" r="14"></circle></svg></div>`;
}

// Registered to the original plate exactly as components/landing/RunScene.tsx.
// The script changes only transforms and the moving belt, leaving the source
// engraving and its accessible static image intact whenever playback stops.
function runningScene(id: TranslatedIntro['id']): string {
  const motion = { alice, queen, swings, lifts, tilts };
  const prefix = `home-run-${id}`;
  const plate = (cut: keyof typeof cuts) => `<use href="#${prefix}-print" clip-path="url(#${prefix}-${cut})"></use>`;
  const leg = (name: string, pose: readonly number[], royal: boolean, far: boolean) => {
    const [x, y, shin, shoe] = pose;
    return `<g data-run-leg="${name}" transform="translate(${x} ${y}) scale(${royal ? 1.15 : 1})" stroke="#191815" stroke-width="5" stroke-linejoin="round"><g data-run-shin transform="rotate(${shin})"><path fill="${royal ? '#a05a41' : '#fffdf8'}" d="M-18 6Q-17-31-27-69C-41-132-36-158 0-162Q43-162 26-86L17 5Z"></path><path fill="none" stroke-width="${far ? 6 : 3}" d="M-33-131l30-25m-30 38l32-26m-31 39l28-25m-26 36l22-19m-20 31l17-16m-15 27l15-14m-12 26l15-13m-13 24l11-10m-10 21l10-10m-9 21l12-10"></path></g><g data-run-shoe transform="rotate(${shoe})"><path fill="#191815" d="M-21-13Q-3 4 19-13L32 2C57 12 69-6 81 3Q87 12 72 23Q53 35 28 28L3 24V33H-21L-21 23Q-30 15-21-13Z"></path><path fill="none" stroke="#fffdf8" stroke-width="3" d="M-18 21Q-4 17 28 24Q64 32 79 10M-17-5L-20 6M41 8Q60 10 70 5"></path><path fill="${royal ? '#a05a41' : '#191815'}" stroke="#fffdf8" stroke-width="3" d="M9 0L22-9L31 2L17 12Z"></path></g></g>`;
  };
  return `<div class="v2-rail-scene" data-run-poses="${escape(JSON.stringify(motion))}" aria-hidden="true" hidden><svg viewBox="0 0 1448 1086" aria-hidden="true" data-run-frame="0" focusable="false"><defs><image id="${prefix}-print" data-run-print data-run-href="/illustrations/red-queen.svg" width="1448" height="1086"></image>${Object.entries(cuts).map(([name, d]) => `<clipPath id="${prefix}-${name}"><path d="${d}"></path></clipPath>`).join('')}<pattern id="${prefix}-checks" data-run-belt width="180" height="48" patternUnits="userSpaceOnUse" patternTransform="translate(180 835) rotate(1.45) skewX(-55)"><path fill="#191815" d="M0 0H90V24H0ZM90 24H180V48H90Z"></path></pattern></defs>
${plate('base')}<path d="${cuts.belt}" fill="var(--run-paper, #f5f7f9)"></path><path d="${cuts.belt}" stroke="#191815" stroke-width="4" fill="url(#${prefix}-checks)"></path><g data-run-body transform="translate(0 0)"><g data-run-alice transform="rotate(0 743 451)"><g clip-path="url(#${prefix}-aliceLegs)"><g data-run-alice-legs transform="rotate(0 743 451) translate(0 0)">${leg('alice-far', motion.alice[5], false, true)}${leg('alice-near', motion.alice[0], false, false)}</g></g><g data-run-sleeve transform="rotate(0 432 428)">${plate('sleeve')}</g><path fill="var(--run-paper, #f5f7f9)" d="M231 615L397 542L447 516L453 466L509 513L579 665L357 706Z"></path>${plate('alice')}</g><g data-run-queen transform="rotate(0 743 451)"><g clip-path="url(#${prefix}-queenLegs)"><g data-run-queen-legs transform="rotate(0 743 451) translate(0 0)">${leg('queen-far', motion.queen[5], true, true)}${leg('queen-near', motion.queen[0], true, false)}</g></g><g data-run-fist transform="rotate(0 1148 402)">${plate('fist')}</g>${plate('queen')}</g></g></svg></div>`;
}

/** Lower homepage only: the caller owns the document, hero, assets and scripts. */
export function homeSections(id: TranslatedIntro['id'], posts: FeaturedPost[]): string {
  const copy = homeCopy[id];
  const intro = introCopy[id];
  const extra = sectionCopy[id];
  const locale = introLanguages.find(item => item.id === id)!;
  const demoVersion = capture.demo?.version ? `v${capture.demo.version}` : 'bernstein';
  const previewSizes = '(max-width: 700px) calc(100vw - 40px), min(648px, 54vw)';
  const figures = WEBUI_SCREENS.map((screen, index) => `<label class="v2-shot-choice">
<input type="radio" name="dashboard-screen" value="${screen.slug}" data-select-shot="${index}" aria-controls="home-shot-${index}"${index === 0 ? ' checked' : ''}><span>${escape(copy.screens[index])}</span></label>
<figure class="v2-shot" id="home-shot-${index}" data-gallery-shot="${index}" data-shot-title="${escape(copy.screens[index])}" data-shot-slug="${screen.slug}">
<a class="v2-shot-frame" href="${webUiScreenSrc(screen.slug, 'light', 2880)}" data-open-shot="${index}">
<span class="v2-shot-bar"><span>${demoVersion} · ${extra.captured} ${capture.capturedAt}</span><span>${extra.enlarge}</span></span>
<picture><source media="(prefers-color-scheme: dark)" srcset="${webUiScreenSrcSet(screen.slug, 'dark')}" sizes="${previewSizes}"><img src="${webUiScreenSrc(screen.slug, 'light', 1440)}" srcset="${webUiScreenSrcSet(screen.slug, 'light')}" sizes="${previewSizes}" width="${WEBUI_SCREEN_SIZE.width}" height="${WEBUI_SCREEN_SIZE.height}" loading="lazy" decoding="async" alt="${escape(copy.screens[index] + '. ' + copy.screenDescriptions[index])}"></picture>
</a><figcaption>${escape(copy.screenDescriptions[index])}</figcaption></figure>`).join('');

  const cards = posts.slice(0, 3).map(post => {
    const date = post.fm.date ? new Date(post.fm.date) : undefined;
    const dateLabel = date && !Number.isNaN(date.getTime())
      ? date.toLocaleDateString(locale.lang, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : post.fm.date;
    const minutes = typeof post.readingMinutes === 'number' && Number.isFinite(post.readingMinutes) && post.readingMinutes > 0
      ? `<span>${post.readingMinutes} ${extra.minutes}</span>` : '';
    return `<a href="/blog/${encodeURIComponent(post.slug)}" class="v2-blog-pick" lang="en" hreflang="en">${cover(post)}<div class="v2-blog-pick-body">
<div class="v2-blog-pick-meta" lang="${locale.lang}">${dateLabel ? `<time datetime="${escape(post.fm.date!)}">${escape(dateLabel)}</time>` : ''}${dateLabel && minutes ? '<span aria-hidden="true">·</span>' : ''}${minutes}</div>
<h3 class="v2-blog-pick-title">${escape(post.fm.title)}</h3>${post.fm.description ? `<p class="v2-blog-pick-desc">${escape(post.fm.description)}</p>` : ''}</div></a>`;
  }).join('');

  const labels = extra.links;
  const groups: [string, string][][] = [
    [[intro.demo, 'https://demo.bernstein.run/'], [intro.install, '/cli-quickstart'], [labels[0], '#how'], [copy.ecosystem, '/built-with'], ['PyPI', 'https://pypi.org/project/bernstein/']],
    [[intro.docs, 'https://docs.bernstein.run/'], [copy.ask, '#ask'], [copy.verify, 'https://mcp.bernstein.run/verify'], [labels[1], 'https://github.com/sipyourdrink-ltd/bernstein-addons'], [labels[2], '/compare'], [labels[3], '/benchmarks'], [labels[4], '/cost'], ['DeepWiki', 'https://deepwiki.com/sipyourdrink-ltd/bernstein']],
    [['GitHub', 'https://github.com/sipyourdrink-ltd/bernstein'], [labels[5], 'https://github.com/sipyourdrink-ltd/bernstein/discussions'], [labels[6], '/blog'], ['RSS', '/rss.xml'], ['LinkedIn', 'https://www.linkedin.com/company/bernstein-run/'], [labels[7], '/sponsors'], [labels[8], 'https://star-history.com/#sipyourdrink-ltd/bernstein']],
    [[labels[9], '/about'], [labels[10], '/.well-known/security.txt'], ['Apache 2.0', 'https://www.apache.org/licenses/LICENSE-2.0'], [copy.privacy, locale.path + '/privacy'], [copy.terms, '/terms'], [copy.credits, '/third-party-notices'], ['forte@bernstein.run', 'mailto:forte@bernstein.run'], ['404', '/404']],
  ];
  const groupIds = ['footer-start', 'footer-use', 'footer-community', 'footer-legal'];
  const sister = mahler2(id);
  const siblings = ecosystem.filter(item => item.id !== 'bernstein').map(item => link(item.href, item.id === 'yople' ? copy.yople : copy.roplu)).join('') + (sister ? link(sister.pageUrl, 'Mahler2') : '');
  const command = (value: string) => `<code class="v2-mono-inline" lang="en" dir="ltr" translate="no">${escape(value)}</code>`;

  return `<section class="v2-section v2-shots" id="web-ui" aria-labelledby="screens-heading">
<span id="dashboard" class="home-section-anchor" aria-hidden="true"></span>
<div class="v2-shots-gallery home-gallery" role="group" aria-label="${escape(copy.screensHeading)}" data-gallery>
<div class="v2-shots-head"><h2 id="screens-heading">${escape(copy.screensHeading)}</h2><p>${link('https://demo.bernstein.run/', 'demo.bernstein.run')} ${escape(copy.screensLead)}</p></div>${figures}</div>
<dialog class="v2-shots-dialog" aria-label="${escape(copy.gallery)}" aria-describedby="webui-shot-desc" data-gallery-dialog>
<div class="v2-shots-dialog-inner"><div class="v2-shots-dialog-head"><p class="v2-shots-dialog-title"><span data-dialog-title>${escape(copy.screens[0])}</span><span class="v2-shots-dialog-count" data-dialog-count>1 / ${WEBUI_SCREENS.length}</span></p>
<div class="v2-shots-dialog-actions"><button type="button" data-gallery-previous aria-label="${escape(copy.previous)}">${escape(copy.previous)}</button><button type="button" data-gallery-next aria-label="${escape(copy.next)}">${escape(copy.next)}</button>
<button type="button" data-gallery-zoom aria-pressed="false" aria-label="${escape(extra.zoomLabel)}" data-zoom-label="${escape(extra.zoomLabel)}" data-fit-label="${escape(extra.fitLabel)}" data-zoom-text="${extra.zoom}" data-fit-text="${extra.fit}" hidden>${extra.zoom}</button>
<button type="button" data-gallery-close aria-label="${escape(copy.closeImage)}">${escape(copy.closeImage)}</button></div></div>
<div class="v2-shots-stage" data-gallery-stage data-zoomed="false" role="region" aria-label="${escape(copy.gallery)}" tabindex="0"><img alt="" width="${WEBUI_SCREEN_SIZE.width}" height="${WEBUI_SCREEN_SIZE.height}" data-dialog-image></div>
<p id="webui-shot-desc" class="v2-shots-dialog-desc" data-dialog-caption></p></div></dialog></section>

<section class="v2-rail" id="how" aria-labelledby="how-heading"><div class="v2-rail-inner"><div class="v2-rail-intro"><div><h2 id="how-heading">${escape(copy.pipelineHeading)}</h2><p>${escape(copy.pipelineLead)}</p>${link('https://docs.bernstein.run/en/latest/getting-started/first-run/', copy.pipelineGuide)}</div>
<div class="v2-rail-art"><div class="v2-rail-run" data-run-ready="false" data-run-running="false"><figure class="syd-illustration syd-illustration--section"><img src="/illustrations/red-queen.svg" width="1448" height="1086" loading="lazy" decoding="async" alt="${escape(copy.pipelineAlt)}"></figure>${runningScene(id)}</div>
<button type="button" class="v2-rail-loop" data-run-toggle hidden disabled aria-pressed="false" aria-label="${extra.runPlay}" title="${extra.runPlay}" data-run-play-label="${extra.runPlay}" data-run-stop-label="${extra.runStop}" data-run-play-text="${extra.runPlayText}" data-run-stop-text="${extra.runStopText}"><span><svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path data-run-icon d="M2 1l9 5-9 5z"></path></svg><b data-run-label>${extra.runPlayText}</b></span></button></div></div>
<ol class="v2-rail-pipe">${copy.stages.map(([name, detail], index) => `<li class="v2-rail-ph"><div class="v2-n">0${index + 1}</div><div class="v2-label"><em>${escape(name)}</em></div><div class="v2-det">${escape(detail)}</div></li>`).join('')}</ol></div></section>

<section class="v2-section v2-blog-strip" id="from-the-blog" aria-labelledby="from-the-blog-heading"><div class="v2-blog-head"><div class="v2-blog-head-copy"><p class="v2-kicker">${escape(copy.blog)}</p><h2 id="from-the-blog-heading">${extra.blogTitle} <em>${extra.blogEmphasis}</em></h2><p class="v2-blog-sub">${escape(copy.blogLink)}</p></div>${link('/blog', copy.blogLink, 'v2-blog-all')}</div>${cards ? `<div class="v2-blog-grid">${cards}</div>` : ''}</section>

<section class="v2-section v2-evidence" id="audit" aria-labelledby="audit-heading"><div><p class="v2-kicker">${extra.auditKicker}</p><h2 id="audit-heading">${escape(copy.auditHeading)}</h2>
<p>${escape(copy.auditLead)}<br>${command('bernstein run --audit --goal "your task"')}</p><p>${escape(copy.auditCheck)} ${command('bernstein audit verify')}</p><p>${escape(copy.receipt)} ${command('bernstein verify receipt')}</p></div>
<div class="v2-term" role="img" aria-label="${escape(extra.terminal)}"><div class="v2-term-chrome"><span class="v2-title" lang="en" dir="ltr" translate="no">~/proj $ bernstein audit verify</span></div><div class="v2-term-body" aria-hidden="true" lang="en" dir="ltr" translate="no">
<div class="v2-term-comment c-mute"># reading .sdd/audit/2026-07-24.jsonl · 412 entries · 18m04s span</div><div class="v2-term-rows">${auditEvents.map(([time, event, status, hash, detail]) => `<div class="v2-term-row"><span class="c-acc">${time}</span><span class="${status}">${event}</span><span class="c-hash">${hash}</span><span class="v2-term-detail">${escape(detail)}</span></div>`).join('')}</div>
<div class="v2-term-footer"><div class="v2-term-meta"><span class="c-mute">verify chain</span><span class="v2-term-meta-val"><span class="c-ok">ok ✓</span> <span class="c-mute">412/412 entries · last hash 4d2e09cb…</span></span></div><div class="v2-term-meta"><span class="c-mute">hmac key</span><span class="v2-term-meta-val c-acc">~/.local/state/bernstein/audit.key</span></div></div></div></div></section>

<section class="v2-section v2-faq" id="faq" aria-labelledby="faq-heading"><h2 id="faq-heading">${escape(copy.faqHeading)}</h2><div class="v2-grid home-faq">${copy.faq.map(([question, answer]) => `<article class="v2-qa"><h3 class="v2-q">${escape(question)}</h3><div class="v2-a">${escape(answer)}</div></article>`).join('')}</div></section>

<section class="v2-email" id="subscribe" aria-labelledby="subscribe-heading"><div class="v2-email-inner"><div><h3 id="subscribe-heading">${escape(copy.newsletter)}</h3><p>${escape(copy.newsletterLead)}</p></div>
<form class="v2-email-form" data-newsletter hidden data-success="${escape(copy.thanks)}" data-error="${escape(copy.subscribeError)}"><label class="home-visually-hidden" for="home-email">${escape(copy.email)}</label><input id="home-email" type="email" name="email" inputmode="email" autocomplete="email" placeholder="you@company.com" aria-label="${escape(copy.email)}" required><button type="submit">${escape(copy.subscribe)}</button><p class="home-newsletter-status" role="status" data-newsletter-status></p></form>
<noscript>${link('/#subscribe', copy.subscribe + ' · English')}</noscript></div></section>
</main>
<footer><div class="footer-inner"><div class="footer-brand"><span class="footer-logo">bernstein<span>.run</span></span><p class="footer-tagline">${extra.footerTagline}</p></div><div class="footer-links">${groups.map((items, index) => `<nav class="footer-col" aria-labelledby="${groupIds[index]}"><h2 id="${groupIds[index]}">${extra.groups[index]}</h2>${items.map(([label, href]) => link(href, label, href === '/rss.xml' ? 'rss-subscribe-link' : '')).join('')}${index === 2 ? `<p class="footer-support">${escape(copy.support)} ${link('https://github.com/sipyourdrink-ltd/bernstein/blob/main/CONTRIBUTING.md', copy.contribute)} · ${link('https://bernstein.run/sponsors', copy.sponsor)}.</p>` : ''}</nav>`).join('')}</div>
${recommendationsHtml(id)}
<nav class="footer-files home-files" aria-label="${escape(copy.machineFiles)}">${['llms.txt', 'llms-full.txt', 'ai.txt', 'sitemap.xml', 'humans.txt'].map(file => link('/' + file, file, file === 'llms.txt' ? 'footer-llms-link' : '')).join('')}</nav>
<nav class="footer-files footer-ecosystem home-siblings" aria-label="${escape(copy.ecosystem)}">${siblings}</nav><div class="footer-bottom"><p>${escape(copy.ownerCredit)} (<a href="https://alexchernysh.com" rel="me author">alexchernysh.com</a>). ${escape(copy.kindness)} · <a href="https://github.com/chernistry" rel="me author">GitHub @chernistry</a> · <a href="https://x.com/alex_chernysh" rel="me author">X @alex_chernysh</a></p><p>${escape(copy.namesake)}</p></div></div></footer>
<a href="#top" class="back-to-top back-to-top-visible home-back" data-back-to-top aria-label="${escape(copy.back)}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m5 12 7-7 7 7M12 5v14"></path></svg></a>`;
}

