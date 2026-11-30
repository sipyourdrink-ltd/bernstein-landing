#!/usr/bin/env node
/**
 * Build-time sync of shared footer and 404 metadata from public repo
 * `sipyourdrink-ltd/legal` (zero CI secrets).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(root, 'data/shared-legal.json');
const ref = process.env.LEGAL_REF || 'caf6c7b088987f8cd586a0fd048cdff9a0f6d6a1';
const baseUrl = `https://raw.githubusercontent.com/sipyourdrink-ltd/legal/${ref}/v1`;

async function fetchJson(name) {
  const res = await fetch(`${baseUrl}/${name}`, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${name}`);
  return res.json();
}

async function main() {
  if (process.env.SYNC_LEGAL !== '1' && fs.existsSync(outPath)) {
    console.log('sync-legal: using committed snapshot (set SYNC_LEGAL=1 to refresh).');
    return;
  }
  try {
    const [footer, notFound] = await Promise.all([
      fetchJson('footer.json'),
      fetchJson('not-found.json'),
    ]);
    const payload = { source: 'sipyourdrink-ltd/legal', ref, footer, notFound };
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    console.log(`sync-legal: updated ${path.relative(root, outPath)} from ${ref.slice(0, 7)}`);
  } catch (err) {
    if (fs.existsSync(outPath)) {
      console.warn(`sync-legal: fetch failed (${err.message}); keeping committed snapshot.`);
      return;
    }
    throw err;
  }
}

main();
