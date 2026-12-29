import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';

test('privacy translations keep every section and paragraph and have live routes', () => {
  const doc = JSON.parse(fs.readFileSync('data/shared-legal.json', 'utf8')).privacy;
  const routes = { en: 'app/privacy/page.tsx', ru: 'app/ru/privacy/page.tsx', hi: 'app/hi/privacy/page.tsx', 'zh-Hans': 'app/zh-hans/privacy/page.tsx' };
  assert.deepEqual(doc.supportedLocales, Object.keys(routes));
  for (const [locale, file] of Object.entries(routes)) {
    const loc = doc.locales[locale];
    assert.ok(fs.existsSync(file), `${locale}: missing route`);
    assert.ok(fs.readFileSync(file, 'utf8').includes(`privacyMetadata('${locale}')`));
    assert.equal(loc.sections.length, doc.locales.en.sections.length);
    assert.equal(loc.operatorDisclosure, loc.sections[0].paragraphs[1]);
    assert.ok(loc.updatedLabel.includes(doc.updatedAt));
    if (locale !== 'en') assert.equal(loc.sourceHash, createHash('sha256').update(JSON.stringify(doc.locales.en)).digest('hex'), `${locale}: English source changed; review translation`);
    for (const [i, section] of loc.sections.entries()) {
      const source = doc.locales.en.sections[i];
      assert.equal(section.id, source.id);
      assert.equal(section.paragraphs.length, source.paragraphs.length);
      assert.equal((section.bullets || []).length, (source.bullets || []).length);
      if (locale !== 'en') {
        assert.notEqual(section.heading, source.heading);
        for (const paragraph of section.paragraphs) assert.ok(paragraph.trim().length > 10);
      }
    }
    const body = JSON.stringify(loc);
    for (const token of ['Umami', '24', 'Do Not Track', 'Global Privacy Control', 'umami:disabled', 'chat.message', '/api/ask', '?q=', 'https://mcp.deepwiki.com/mcp', 'Cognition AI, Inc.', 'https://cognition.com/legal/privacy-policy', 'sipyourdrink-ltd/bernstein', 'forte@bernstein.run']) assert.ok(body.includes(token), `${locale}: missing ${token}`);
  }
});
