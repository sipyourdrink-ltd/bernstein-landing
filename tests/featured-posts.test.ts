import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import matter from 'gray-matter';
import ts from 'typescript';

const require = createRequire(import.meta.url);

function loadComponent(file: string, hanukkahActive = false) {
  const exports: Record<string, any> = {};
  const code = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.React,
      esModuleInterop: true,
    },
  }).outputText;
  vm.runInNewContext(
    code,
    {
      exports,
      module: { exports },
      React,
      console,
      process,
      require: (name: string) => {
        if (name === '@/components/seasonal/HanukkahDecor') {
          return { useHanukkahSeason: () => hanukkahActive };
        }
        if (name === 'next/image') {
          return function TestImage({
            unoptimized: _unoptimized,
            preload: _preload,
            ...props
          }: any) {
            return React.createElement('img', props);
          };
        }
        if (name === 'next/link') {
          return function TestLink({ href, children, ...props }: any) {
            return React.createElement('a', { href, 'data-next-link': '', ...props }, children);
          };
        }
        return require(name);
      },
    },
    { filename: file },
  );
  return exports;
}

test('exactly three blog posts are flagged featured: true', () => {
  const blogDir = path.resolve('content/blog');
  const slugs = readdirSync(blogDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  const featured = slugs
    .map((slug) => {
      const raw = readFileSync(path.join(blogDir, slug, 'index.mdx'), 'utf8');
      const { data } = matter(raw);
      return { slug, date: String(data.date ?? ''), featured: data.featured === true };
    })
    .filter((p) => p.featured)
    .sort((a, b) => b.date.localeCompare(a.date));

  assert.equal(featured.length, 3);
  assert.deepEqual(
    featured.map((p) => p.slug),
    ['bernstein-org-kit', 'v4-0-release', 'introducing-bernstein'],
  );
});

test('FeaturedPosts renders an architectural plate when a featured post has no cover', () => {
  const { FeaturedPosts } = loadComponent('components/landing/FeaturedPosts.tsx');
  const html = renderToStaticMarkup(
    React.createElement(FeaturedPosts, {
      posts: [
        {
          slug: 'bernstein-org-kit',
          readingMinutes: 3,
          fm: {
            title: 'bernstein-org-kit: modeling an agentic company',
            description: 'Starter org kit for Bernstein.',
            date: '2026-11-25',
            featured: true,
          },
        },
      ],
    }),
  );
  assert.ok(html.includes('v2-blog-pick-plate'));
  assert.ok(!html.includes('<img'));
});

test('FeaturedPosts caps rendered cards at 3 even if passed 4+ posts', () => {
  const { FeaturedPosts, MAX_FEATURED_POSTS } = loadComponent(
    'components/landing/FeaturedPosts.tsx',
  );
  assert.equal(MAX_FEATURED_POSTS, 3);

  const sample = ['a', 'b', 'c', 'd'].map((id, idx) => ({
    slug: `post-${id}`,
    readingMinutes: idx + 1,
    fm: {
      title: `Post ${id}`,
      description: `Description ${id}`,
      date: `2026-11-0${idx + 1}`,
      featured: true,
      cover: '/blog/covers/20-v4-0-release.png',
      coverAlt: 'Example diagram.',
    },
  }));

  const html = renderToStaticMarkup(React.createElement(FeaturedPosts, { posts: sample }));
  assert.match(html, /3\s*pieces,\s*<em>hand-picked<\/em>\./);
  assert.equal((html.match(/class="v2-blog-pick"/g) ?? []).length, 3);
  assert.ok(!html.includes('/blog/post-d'));
  assert.ok(html.includes('href="/blog"'));
});

test('v4-0-release has a 1200x630 PNG cover and links to releases/latest', () => {
  const raw = readFileSync('content/blog/v4-0-release/index.mdx', 'utf8');
  const { data, content } = matter(raw);

  assert.equal(data.cover, '/blog/covers/20-v4-0-release.png');
  assert.ok(typeof data.coverAlt === 'string' && data.coverAlt.trim().length > 10);

  const png = readFileSync(`public${data.cover}`);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);

  const hrefs = Array.from(
    content.matchAll(/\]\((https:\/\/[^)\s]+)\)/g),
    (m) => new URL(m[1]),
  );
  assert.ok(
    hrefs.some(
      (u) =>
        u.hostname === 'github.com' &&
        u.pathname === '/sipyourdrink-ltd/bernstein/releases/latest',
    ),
    'v4-0-release must direct readers to releases/latest for installs/upgrades',
  );
  assert.ok(
    hrefs.some(
      (u) =>
        u.hostname === 'github.com' &&
        u.pathname === '/sipyourdrink-ltd/bernstein/releases/tag/v4.0.0',
    ),
  );
});

test('bernstein-org-kit has a 1200x630 PNG cover', () => {
  const raw = readFileSync('content/blog/bernstein-org-kit/index.mdx', 'utf8');
  const { data } = matter(raw);

  assert.equal(data.cover, '/blog/covers/21-org-kit.png');
  assert.ok(typeof data.coverAlt === 'string' && data.coverAlt.trim().length > 10);

  const png = readFileSync(`public${data.cover}`);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
});

test('the Hanukkah pin replaces only org-kit during the season', () => {
  const item = (slug: string) => ({ slug, readingMinutes: 1, fm: { title: slug, date: '2026-12-06' } });
  const posts = ['bernstein-org-kit', 'v4-0-release', 'introducing-bernstein'].map(item);
  const hanukkahPost = item('miracles-with-receipts');

  for (const active of [true, false]) {
    const { FeaturedPosts } = loadComponent('components/landing/FeaturedPosts.tsx', active);
    const html = renderToStaticMarkup(React.createElement(FeaturedPosts, { posts, hanukkahPost }));
    assert.equal(html.includes('/blog/miracles-with-receipts'), active);
    assert.equal(html.includes('/blog/bernstein-org-kit'), !active);
    if (active) assert.match(html, /<a href="\/blog\/miracles-with-receipts" class="v2-blog-pick">/);
    assert.match(html, /<a href="\/blog\/v4-0-release" data-next-link=""/);
    assert.ok(html.includes('/blog/v4-0-release'));
    assert.ok(html.includes('/blog/introducing-bernstein'));
  }
});
