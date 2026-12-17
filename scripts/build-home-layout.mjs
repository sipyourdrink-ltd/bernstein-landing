/**
 * Static HTML route handlers do not inherit Next's layout CSS. Compile the
 * homepage sources with the site's PostCSS plugin, in the same cascade order.
 * The extra rules only handle translation, no-script and native controls.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';

const sheets = [
  'styles/syd-tokens.css', 'styles/globals.css', 'styles/ux-typography.css',
  'styles/ux-layout.css', 'styles/ux-cards.css', 'styles/ux-editorial.css',
  'styles/ux-blog.css', 'styles/ux-ask.css', 'styles/ux-docs-bot.css',
  'styles/ux-redesign.css', 'styles/ux-conv.css', 'styles/ux-shots.css',
  'styles/illustrations.css', 'styles/ux-hero-ask.css', 'styles/ux-home.css',
  'styles/quick-install.css', 'components/landing/QuickInstall.css',
  'components/landing/PipelineRailMini.css',
  'styles/home-install.css', 'styles/home-sections.css',
];
const css = await Promise.all(sheets.map(async file => {
  const source = await readFile(file, 'utf8');
  if (file !== 'styles/globals.css') return source;
  return (await postcss([tailwind({ optimize: true })]).process(source, { from: resolve(file) })).css;
}));
await writeFile('public/home-layout.css', css.join('\n'));
