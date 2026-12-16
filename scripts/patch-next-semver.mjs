/**
 * GHSA-rfgr-cjwv-66j6. Next ships its own compiled semver. Reuse the
 * comparator scanner already installed for sharp, preserving Next's API.
 * Remove this step and its npm invocations when Next ships the upstream fix.
 * https://github.com/npm/node-semver/pull/918
 */
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const original = '06aae39c6ddd702bd80a5e1e6bdaf954f515fe00e29293fd4484970a5c839423';
const patched = 'ed86ec406c96395cb130a232c0ef31590de40ae7c411f3e2d15ce9c0e107ad91';
const helper = 'semver/internal/trim-comparator-whitespace.js';
const verify = process.argv[2] === '--verify-standalone';
if (process.argv.length !== (verify ? 3 : 2)) throw new Error('Expected no arguments or --verify-standalone');
const modules = join(import.meta.dirname, '..', verify ? '.next/standalone' : '.', 'node_modules');
const vendor = 'next/dist/compiled/semver';
const entry = join(modules, vendor, 'index.js');
const sha256 = data => createHash('sha256').update(data).digest('hex');

function check(condition, part) {
  if (!condition) throw new Error('Review Next semver backport before building. Unexpected ' + part);
}

for (const [name, version] of [['next', '16.5.2'], ['semver', '7.8.6']]) {
  const pkg = JSON.parse(readFileSync(join(modules, name, 'package.json'), 'utf8'));
  check(pkg.name === name && pkg.version === version, name + ' package');
}

// Verify resolution from the actual callers. An incomplete standalone tree
// could otherwise silently find a copy in the build's parent node_modules.
const manifest = readFileSync(join(modules, vendor, 'package.json'));
check(sha256(manifest) === '3b7c2da335e6f7d178a13d32917fc6ad85d62e6ca2cda2513e52815aa7ca95e9', 'compiled semver manifest');
const resolved = createRequire(join(modules, 'next/package.json')).resolve(vendor);
check(resolved === entry && realpathSync(entry) === entry, 'Next bundle path');
const scanner = createRequire(entry).resolve(helper);
const constants = createRequire(scanner).resolve('./constants');
check(scanner === join(modules, helper) && constants === join(modules, 'semver/internal/constants.js'), 'helper paths');
check(sha256(readFileSync(scanner)) === '828e567bc845d9d26a04f66fc442b48be3b2d8e27161733fae15325cd7ea428b', 'scanner');
check(sha256(readFileSync(constants)) === '8274b2f7ce15171895c43ef98c0da88aeeda1cf937bffe3c23893f159f3cddaa', 'constants');

const source = readFileSync(entry);
if (!verify && sha256(source) === original) {
  // semver 7.8.6 classes/range.js normalizes whitespace before it calls
  // the scanner. Do that per comparator set to retain Next's Range.raw.
  const code = source.toString('utf8')
    .replace('e=e.trim();const t=r?i[a.HYPHENRANGELOOSE]', 'e=e.trim().replace(/\\s+/g," ");const t=r?i[a.HYPHENRANGELOOSE]')
    .replace('e=e.replace(i[a.COMPARATORTRIM],l);o("comparator trim",e,i[a.COMPARATORTRIM]);',
      'e=trimComparatorWhitespace(e);o("comparator trim",e);')
    .replace('const{re:i,t:a,comparatorTrimReplace:l,tildeTrimReplace:c,caretTrimReplace:p}=t(962);',
      'const trimComparatorWhitespace=require("' + helper + '");const{re:i,t:a,tildeTrimReplace:c,caretTrimReplace:p}=t(962);');

  // The standalone tracer omits semver/LICENSE. Ship its ISC notice here.
  const license = readFileSync(join(modules, 'semver/LICENSE'), 'utf8');
  const output = '/* semver 7.8.6 comparator whitespace normalization\n' + license + '*/\n' + code;
  check(sha256(output) === patched, 'patch output');
  const tmp = entry + '.' + randomUUID();
  writeFileSync(tmp, output, { flag: 'wx' });
  renameSync(tmp, entry);
}
check(sha256(readFileSync(entry)) === patched, verify ? 'standalone bundle' : 'installed bundle');
console.log('Verified Next semver backport in ' + (verify ? 'standalone' : 'node_modules'));
