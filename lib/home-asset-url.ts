import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type HomeAsset = 'home-layout.css' | 'home-install.js' | 'quick-install.js' | 'docs-assistant.mjs' | 'home-locales.js';

export function homeAssetUrl(asset: HomeAsset): string {
  // The CDN gives these public files a long browser TTL. Use the served
  // bytes, including the generated CSS, so changed files get a new key.
  const version = createHash('sha256').update(readFileSync(join(process.cwd(), 'public', asset))).digest('hex');
  return `/${asset}?v=${version}`;
}
