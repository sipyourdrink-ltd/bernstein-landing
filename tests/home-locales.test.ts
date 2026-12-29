import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { homeCopy } from '../lib/home-copy.ts';
import { introAlternates, introCommands, introLanguages, type TranslatedIntro } from '../lib/intro-locales.ts';
import { homeInstallCommands, localizedHomeResponse } from '../lib/localized-home.ts';
import { buildSitemapUrls, buildSitemapXml } from '../lib/sitemap.ts';

const locales = introLanguages.filter((locale): locale is TranslatedIntro => locale.id !== 'en');

test('footer credits and the machine-readable navigation name are localized', async () => {
  for (const locale of locales) {
    const copy = homeCopy[locale.id];
    const html = await localizedHomeResponse(locale.id).text();
    for (const value of [copy.ownerCredit, copy.kindness, copy.namesake]) assert.ok(html.includes(value));
    assert.ok(html.includes(`aria-label="${copy.machineFiles}"`));
    assert.ok(html.includes(`href="${locale.path}/privacy"`), `${locale.id}: privacy link must use the matching language`);
    assert.doesNotMatch(html, /Made by one person|Please be kind|Named for Leonard Bernstein|aria-label="Machine-readable files"/);
  }
});

test('localized homepages have matching copy, reciprocal metadata and complete sections', async () => {
  for (const locale of locales) {
    assert.deepEqual(Object.keys(homeCopy[locale.id]).sort(), Object.keys(homeCopy.ru).sort());
    const response = localizedHomeResponse(locale.id, [{ slug: 'v4-0-release', fm: { title: 'Bernstein 4.0.0' } }]);
    const html = await response.text();
    assert.equal(response.headers.get('Content-Language'), locale.lang);
    assert.ok(html.includes(`<html lang="${locale.lang}"`));
    assert.ok(html.includes(`rel="canonical" href="${introAlternates[locale.lang]}"`));
    for (const [lang, href] of Object.entries(introAlternates)) {
      assert.ok(html.includes(`rel="alternate" hreflang="${lang}" href="${href}"`));
    }
    for (const id of ['main', 'quick-install', 'ask', 'beta-notice', 'web-ui', 'how', 'from-the-blog', 'audit', 'faq', 'subscribe']) {
      assert.ok(html.includes(`id="${id}"`), `${locale.id}: missing ${id}`);
    }
    assert.equal(homeCopy[locale.id].faq.length, 4);
    assert.equal(homeCopy[locale.id].stages.length, 4);
    assert.equal(homeCopy[locale.id].screens.length, 5);
    assert.match(html, /HMAC/);
    assert.match(html, /Ed25519/);
    assert.doesNotMatch(html, /<iframe|http-equiv="refresh"/i);
  }
});

test('only the four homepages share reciprocal sitemap language annotations', async () => {
  const urls = await buildSitemapUrls({
    posts: [], seedItems: [], readyAdapters: [], compareEntries: [],
    lastModFromSource: async () => '2026-12-17', buildAt: '2026-12-17',
  });
  const homes = urls.filter(item => item.languages);
  assert.deepEqual(homes.map(item => item.loc), introLanguages.map(item => introAlternates[item.lang]));
  const xml = buildSitemapXml(urls);
  for (const [lang, href] of Object.entries(introAlternates)) {
    assert.equal(xml.split(`<xhtml:link rel="alternate" hreflang="${lang}" href="${href}" />`).length - 1, 4);
  }
});

test('commands retain original bytes and the assistant never puts questions into URLs', async () => {
  for (const locale of locales) {
    const html = await localizedHomeResponse(locale.id).text();
    for (const command of [...introCommands, ...homeInstallCommands.map(([, command]) => command)]) {
      assert.ok(html.includes(command.replaceAll('&', '&amp;')), command);
    }
    assert.doesNotMatch(html, /name="q"|action="\/#ask"/);
    assert.match(html, /<bernstein-ask>/);
    assert.ok(html.includes(homeCopy[locale.id].englishBoundary));
    assert.match(html, /href="https:\/\/deepwiki.com\/sipyourdrink-ltd\/bernstein"/);
    assert.match(html, /href="\/cli-quickstart" hreflang="en"/);
    assert.match(html, /href="https:\/\/docs\.bernstein\.run\/" hreflang="en"/);
    assert.match(html, /localStorage\.getItem\('beta-notice:dismissed'\)/);
  }
});

test('static translations keep the main homepage sections and controls in reading order', async () => {
  const markers = [
    'class="nav-logo"', 'class="home-language-links"', 'class="v2-hero-lede"',
    'class="spines-hero-rule"', 'class="bernstein-install"', 'class="v2-hero-ask"',
    'class="v2-mini-stats"', 'class="v2-fact"', 'class="v2-project-details v2-radio-details"',
    'class="beta-notice"', 'class="social-proof-strip"', 'class="v2-shots-gallery',
    'class="v2-rail-loop"', 'class="v2-section v2-blog-strip"', 'class="v2-term"',
    'class="v2-section v2-faq"', 'class="v2-email-form"', 'class="footer-inner"',
  ];
  for (const { id } of locales) {
    const html = await localizedHomeResponse(id).text();
    let previous = -1;
    for (const marker of markers) {
      const position = html.indexOf(marker);
      assert.ok(position > previous, `${id}: missing or misplaced ${marker}`);
      previous = position;
    }
    assert.match(html, /<audio preload="none"><\/audio>/);
    assert.equal(html.match(/data-stream=/g)?.length, 2);
    assert.equal(html.match(/class="v2-row"/g)?.length, 7);
    assert.match(html, /href="https:\/\/github.com\/sipyourdrink-ltd\/bernstein-addons\/tree\/main\/plugins\/org-kit"/);
  }
});

test('every localized home uses the served CSS and install script hashes as cache keys', async () => {
  for (const { id } of locales) {
    const html = await localizedHomeResponse(id).text();
    for (const file of ['home-layout.css', 'home-install.js']) {
      const asset = readFileSync(new URL(`../public/${file}`, import.meta.url));
      const digest = createHash('sha256').update(asset).digest('hex');
      assert.ok(html.includes(`"/${file}?v=${digest}"`), `${id}: missing current ${file} cache key`);
    }
  }
});
