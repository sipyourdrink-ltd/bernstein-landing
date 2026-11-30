#!/usr/bin/env node
/**
 * Build-time sync of canonical shared footer, 404, Terms, and Privacy
 * from public repo `sipyourdrink-ltd/legal` (zero CI secrets).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(root, 'data/shared-legal.json');
const ref = process.env.LEGAL_REF || '13da0a057f77898eded9b37979405daff68fa3dc';
const baseUrl = `https://raw.githubusercontent.com/sipyourdrink-ltd/legal/${ref}/v1`;

async function fetchJson(relPath) {
  const res = await fetch(`${baseUrl}/${relPath}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${relPath}`);
  return res.json();
}

async function main() {
  if (process.env.SYNC_LEGAL !== '1' && fs.existsSync(outPath)) {
    console.log('sync-legal: using committed snapshot (set SYNC_LEGAL=1 to refresh).');
    return;
  }
  try {
    const [footer, notFound, terms, privacy] = await Promise.all([
      fetchJson('footer.json'),
      fetchJson('not-found.json'),
      fetchJson('legal/bernstein.run/terms.json'),
      fetchJson('legal/bernstein.run/privacy.json'),
    ]);
    const payload = { source: 'sipyourdrink-ltd/legal', ref, footer, notFound, terms, privacy };
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    console.log(`sync-legal: updated ${path.relative(root, outPath)} from ${ref.slice(0, 8)}`);
  } catch (err) {
    if (fs.existsSync(outPath)) {
      console.warn(`sync-legal: fetch failed (${err.message}); keeping committed snapshot.`);
      return;
    }
    throw err;
  }
}

main();
