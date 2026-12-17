import { introCopy } from './intro-copy.ts';
import { introAlternates, introLanguages, type TranslatedIntro } from './intro-locales.ts';
import { homeCopy } from './home-copy.ts';
import { AGENT_INSTALL_PROMPT } from './agent-install-prompt.ts';
import { BETA_NOTICE_DISMISS_KEY, BETA_NOTICE_HIDE_SCRIPT } from '../components/landing/beta-notice-data.ts';
import { WEBUI_SCREENS, webUiScreenSrc } from '../components/landing/webui-screens-data.ts';
import ecosystem from '../data/ecosystem.json' with { type: 'json' };
import version from '../data/bernstein-version.json' with { type: 'json' };
import adapters from '../data/adapter-count.json' with { type: 'json' };

type FeaturedPost = { slug: string; fm: { title: string } };
const origin = 'https://bernstein.run';
export const homeInstallCommands = [
  ['pipx', 'pipx install bernstein'],
  ['brew', 'brew tap chernistry/tap && brew install bernstein'],
  ['uv', 'uv tool install bernstein'],
  ['docker', 'docker run --rm ghcr.io/sipyourdrink-ltd/bernstein'],
] as const;

function escape(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function languageLinks(current: string): string {
  return introLanguages.map(item => `<a href="${item.path}" lang="${item.lang}" hreflang="${item.lang}"${item.id === current ? ' aria-current="page"' : ''}>${item.name}</a>`).join('');
}

export function localizedHomeResponse(id: TranslatedIntro['id'], posts: FeaturedPost[] = []): Response {
  const locale = introLanguages.find(item => item.id === id)!;
  const copy = homeCopy[id];
  const intro = introCopy[id];
  const canonical = origin + locale.path;
  const title = `${intro.title} | Bernstein`;
  const english = (href: string, label: string) => `<a href="${escape(href)}"${href.startsWith('#') ? '' : ' hreflang="en"'}>${escape(label)}</a>`;
  const copyControl = (target: string) => `<button type="button" data-copy="${target}" hidden>${copy.copy}</button>`;
  const figures = WEBUI_SCREENS.map((screen, index) => `<figure id="home-shot-${index}" data-gallery-shot="${index}">
    <a href="${webUiScreenSrc(screen.slug, 'light', 2880)}" data-open-shot="${index}" aria-label="${copy.openImage}: ${copy.screens[index]}">
      <picture><source media="(prefers-color-scheme: dark)" srcset="${webUiScreenSrc(screen.slug, 'dark', 1440)}"><img src="${webUiScreenSrc(screen.slug, 'light', 1440)}" width="2880" height="1800" loading="lazy" alt="${escape(copy.screens[index] + '. ' + copy.screenDescriptions[index])}"></picture>
    </a><figcaption>${copy.screenDescriptions[index]}</figcaption>
  </figure>`).join('');
  const siblingLinks = ecosystem.filter(item => item.id !== 'bernstein').map(item => english(item.href, item.id === 'yople' ? copy.yople : copy.roplu)).join('');
  const targets = Object.fromEntries(ecosystem.map(item => [item.id, item.href]));
  const labels = {
    ru: ['Старт', 'Работа и проверка', 'Сообщество', 'Правовая информация и контакты', 'Как это работает', 'Плагины и дополнения', 'Сравнить адаптеры', 'Измерения', 'Калькулятор расходов', 'Обсуждения GitHub', 'Блог', 'Спонсоры', 'История звёзд', 'О проекте', 'Безопасность'],
    'zh-hans': ['开始', '使用与核验', '社区', '法律与联系', '工作原理', '插件与扩展', '比较适配器', '基准测试', '费用计算器', 'GitHub 讨论', '博客', '赞助者', '星标历史', '关于', '安全'],
    hi: ['शुरू करें', 'उपयोग और सत्यापन', 'समुदाय', 'कानूनी जानकारी और संपर्क', 'यह कैसे काम करता है', 'प्लगइन और ऐड-ऑन', 'अडैप्टर की तुलना', 'बेंचमार्क', 'खर्च कैलकुलेटर', 'GitHub पर चर्चा', 'ब्लॉग', 'प्रायोजक', 'स्टार का इतिहास', 'परिचय', 'सुरक्षा'],
  }[id];
  const footerGroups = [
    [[intro.demo, 'https://demo.bernstein.run/'], [intro.install, '/cli-quickstart'], [labels[4], '#how'], [copy.ecosystem, '/built-with'], ['PyPI', 'https://pypi.org/project/bernstein/']],
    [[intro.docs, 'https://docs.bernstein.run/'], [copy.ask, '#ask'], [copy.verify, 'https://mcp.bernstein.run/verify'], [labels[5], 'https://github.com/sipyourdrink-ltd/bernstein-addons'], [labels[6], '/compare'], [labels[7], '/benchmarks'], [labels[8], '/cost'], ['DeepWiki', 'https://deepwiki.com/sipyourdrink-ltd/bernstein']],
    [['GitHub', 'https://github.com/sipyourdrink-ltd/bernstein'], [labels[9], 'https://github.com/sipyourdrink-ltd/bernstein/discussions'], [labels[10], '/blog'], ['RSS', '/rss.xml'], ['LinkedIn', 'https://www.linkedin.com/company/bernstein-run/'], [labels[11], '/sponsors'], [labels[12], 'https://star-history.com/#sipyourdrink-ltd/bernstein']],
    [[labels[13], '/about'], [labels[14], '/.well-known/security.txt'], ['Apache 2.0', 'https://www.apache.org/licenses/LICENSE-2.0'], [copy.privacy, '/privacy'], [copy.terms, '/terms'], [copy.credits, '/third-party-notices'], ['forte@bernstein.run', 'mailto:forte@bernstein.run'], ['404', '/404']],
  ];
  const html = `<!doctype html>
<html lang="${locale.lang}" data-product="bernstein"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(intro.description)}">
<link rel="canonical" href="${canonical}">
${Object.entries(introAlternates).map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${href}">`).join('\n')}
<meta property="og:type" content="website"><meta property="og:site_name" content="Bernstein"><meta property="og:locale" content="${locale.og}"><meta property="og:url" content="${canonical}"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(intro.description)}"><meta property="og:image" content="${origin}/brand/spines/social-light.png">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(intro.description)}"><meta name="twitter:image" content="${origin}/brand/spines/social-light.png">
<link rel="icon" href="/brand/spines/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/home-locales.css"><script src="/home-locales.js" defer></script>
</head><body id="top" data-home-locale="${id}" data-copy-label="${copy.copy}" data-copied-label="${copy.copied}" data-copy-error="${copy.copyUnavailable}">
<a class="home-skip" href="#main">${intro.skip}</a>
<header class="home-header"><a class="home-brand" href="${locale.path}"><img src="/brand/spines/favicon.svg" width="32" height="32" alt="">bernstein<span>.run</span></a>
<nav aria-label="${copy.primaryNav}">${english('https://demo.bernstein.run/', intro.demo)}${english('/cli-quickstart', intro.install)}${english('https://mcp.bernstein.run/verify', copy.verify)}${english('/built-with', copy.ecosystem)}${english('https://docs.bernstein.run/', intro.docs)}${english('https://deepwiki.com/sipyourdrink-ltd/bernstein', copy.ask)}${english('https://github.com/sipyourdrink-ltd/bernstein', 'GitHub')}</nav>
<nav class="home-languages" aria-label="${intro.languageLabel}">${languageLinks(id)}</nav></header>
<main id="main" tabindex="-1"><section class="home-hero" aria-labelledby="hero-heading"><div>
<p class="home-kicker">${copy.release}: <span translate="no">v${version.version}</span> · ${copy.licensed}</p><h1 id="hero-heading">${copy.headline.map(line => `<span>${line}</span>`).join(' ')}</h1><p class="home-lede">${copy.lede}</p>
<p>${english('https://demo.bernstein.run/', intro.demoLink)} · ${intro.demoLead}</p></div><img src="/illustrations/lion-unicorn.svg" width="1448" height="1086" fetchpriority="high" alt="${copy.heroAlt}"></section>
<section aria-labelledby="facts-heading"><h2 id="facts-heading">${copy.factsHeading}</h2><p>${copy.adapterNames}: ${adapters.count}</p><ul>${copy.facts.map(fact => `<li>${fact}</li>`).join('')}</ul></section>
<p class="home-boundary" id="english-boundary">${copy.englishBoundary}</p>
<section class="home-install" id="quick-install" aria-labelledby="install-heading"><h2 id="install-heading">${intro.quickTitle}</h2>${english('/cli-quickstart', copy.guide)}
<details><summary>${copy.agentPrompt}</summary><p>${copy.agentHint}</p><p>${copy.showPrompt}</p><pre id="home-agent-prompt" lang="en" dir="ltr" translate="no" tabindex="0"><code>${escape(AGENT_INSTALL_PROMPT)}</code></pre>${copyControl('home-agent-prompt')}</details>
${homeInstallCommands.map(([method, command]) => `<details><summary translate="no">${method}</summary><pre id="home-install-${method}" dir="ltr" translate="no" tabindex="0"><code>${escape(command)}</code></pre>${copyControl('home-install-' + method)}${method === 'docker' ? `<p>${copy.docker}</p>` : ''}</details>`).join('')}
<p>${copy.init}</p><pre id="home-init" dir="ltr" translate="no" tabindex="0"><code>bernstein init</code></pre>${copyControl('home-init')}<p role="status" data-copy-status></p></section>
<section id="ask" aria-labelledby="ask-heading"><h2 id="ask-heading">${copy.inquiryHeading}</h2><p id="inquiry-boundary">${copy.inquiryBoundary}</p><form action="/#ask" method="get" class="home-inquiry"><label for="home-question">${copy.inquiryLabel}</label><input id="home-question" name="q" lang="en" dir="auto" required aria-describedby="inquiry-boundary" placeholder="${copy.inquiryPlaceholder}"><button type="submit">${copy.inquirySubmit}</button></form></section>
<aside id="beta-notice" class="home-notice" aria-label="${copy.notice}"><p>${copy.workflowLead} <a href="${targets.yople}">${copy.workflowLabel}</a>. ${copy.infrastructureLead} <a href="${targets.roplu}">${copy.infrastructureLabel}</a>.</p><button type="button" data-dismiss-notice aria-label="${copy.dismiss}" hidden>×</button></aside><script>${BETA_NOTICE_HIDE_SCRIPT}</script>
<section id="web-ui" aria-labelledby="screens-heading"><h2 id="screens-heading">${copy.screensHeading}</h2><p>${copy.screensLead}</p><div class="home-gallery" data-gallery><div class="home-gallery-tabs" role="group" aria-label="${copy.screensHeading}">${copy.screens.map((name, index) => `<a href="#home-shot-${index}" data-select-shot="${index}">${name}</a>`).join('')}</div>${figures}</div>
<dialog aria-label="${copy.gallery}" data-gallery-dialog><button type="button" data-gallery-close>${copy.closeImage}</button><figure><img alt="" data-dialog-image><figcaption data-dialog-caption></figcaption></figure><div><button type="button" data-gallery-previous>${copy.previous}</button><button type="button" data-gallery-next>${copy.next}</button></div></dialog></section>
<section id="how" aria-labelledby="how-heading"><h2 id="how-heading">${copy.pipelineHeading}</h2><p>${copy.pipelineLead}</p>${english('https://docs.bernstein.run/en/latest/getting-started/first-run/', copy.pipelineGuide)}<div class="home-pipeline"><ol>${copy.stages.map(([name, detail]) => `<li><h3>${name}</h3><p>${detail}</p></li>`).join('')}</ol><img src="/illustrations/red-queen.svg" width="1448" height="1086" loading="lazy" alt="${copy.pipelineAlt}"></div></section>
<section id="from-the-blog"><h2>${copy.blog}</h2><ul>${posts.map(post => `<li><a href="/blog/${encodeURIComponent(post.slug)}" lang="en" hreflang="en">${escape(post.fm.title)}</a></li>`).join('')}</ul>${english('/blog', copy.blogLink)}</section>
<section id="audit" aria-labelledby="audit-heading"><h2 id="audit-heading">${copy.auditHeading}</h2><p>${copy.auditLead}</p><pre translate="no" dir="ltr"><code>bernstein run --audit --goal "your task"</code></pre><p>${copy.auditCheck}</p><pre translate="no" dir="ltr"><code>bernstein audit verify</code></pre><p>${copy.receipt}</p><pre translate="no" dir="ltr"><code>bernstein verify receipt</code></pre></section>
<section id="faq" aria-labelledby="faq-heading"><h2 id="faq-heading">${copy.faqHeading}</h2><div class="home-faq">${copy.faq.map(([question, answer]) => `<article><h3>${question}</h3><p>${answer}</p></article>`).join('')}</div></section>
<section id="subscribe" aria-labelledby="subscribe-heading"><h2 id="subscribe-heading">${copy.newsletter}</h2><p>${copy.newsletterLead}</p><form data-newsletter hidden data-success="${copy.thanks}" data-error="${copy.subscribeError}"><label for="home-email">${copy.email}</label><input id="home-email" type="email" name="email" inputmode="email" autocomplete="email" required><button type="submit">${copy.subscribe}</button><p role="status" data-newsletter-status></p></form><noscript>${english('/#subscribe', copy.subscribe + ' · English')}</noscript></section>
</main><footer><div class="home-footer-brand">bernstein.run</div><div class="home-footer-groups">${footerGroups.map((links, group) => `<nav aria-label="${labels[group]}"><h2>${labels[group]}</h2>${links.map(([label, href]) => english(href, label)).join('')}${group === 2 ? `<p>${copy.support} ${english('https://github.com/sipyourdrink-ltd/bernstein/blob/main/CONTRIBUTING.md', copy.contribute)} · ${english('https://bernstein.run/sponsors', copy.sponsor)}.</p>` : ''}</nav>`).join('')}</div>
<nav class="home-files" aria-label="Machine-readable files" lang="en">${['llms.txt', 'llms-full.txt', 'ai.txt', 'sitemap.xml', 'humans.txt'].map(file => english('/' + file, file)).join('')}</nav><nav class="home-siblings" aria-label="${copy.ecosystem}">${siblingLinks}</nav><p lang="en">Made by one person, Alex Chernysh (<a href="https://alexchernysh.com" rel="me author">alexchernysh.com</a>). Please be kind. · <a href="https://github.com/chernistry" rel="me author">GitHub @chernistry</a> · <a href="https://x.com/alex_chernysh" rel="me author">X @alex_chernysh</a></p><p lang="en">Named for Leonard Bernstein. Apache 2.0.</p></footer><a href="#top" class="home-back">${copy.back}</a>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: intro.description, url: canonical, inLanguage: locale.lang, isPartOf: { '@id': origin + '/#website' } }).replaceAll('<', '\\u003c')}</script>
</body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Language': locale.lang } });
}

export const localizedDismissKey = BETA_NOTICE_DISMISS_KEY;
