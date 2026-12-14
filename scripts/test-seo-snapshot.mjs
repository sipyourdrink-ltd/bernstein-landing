import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function fixture(fn) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'seo-offline-')));
  try {
    for (const f of ['scripts/sync-seo.mjs','data/shared-seo.json','seo.lock.json']) {
      fs.mkdirSync(path.dirname(path.join(dir,f)), {recursive:true});
      fs.copyFileSync(path.join(root,f),path.join(dir,f));
    }
    const run = (extra={}) => spawnSync(process.execPath, [path.join(dir,'scripts/sync-seo.mjs'),'--check'], {
      cwd:dir, encoding:'utf8', env:{PATH:process.env.PATH,...extra}});
    fn(dir,run);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
}
test('committed source contract verifies without a source checkout or credentials',()=>fixture((_dir,run)=>{
  assert.equal(run().status,0);
}));
test('missing artifact is a failure',()=>fixture((dir,run)=>{
  fs.unlinkSync(path.join(dir,'data/shared-seo.json'));
  assert.notEqual(run().status,0);
}));
test('modified origin fails even when the JSON remains valid',()=>fixture((dir,run)=>{
  const p=path.join(dir,'data/shared-seo.json'), data=JSON.parse(fs.readFileSync(p,'utf8'));
  data.site.origin='https://wrong.example';fs.writeFileSync(p,JSON.stringify(data));
  assert.notEqual(run().status,0);
}));
test('an unpinned reference cannot pass',()=>fixture((dir,run)=>{
  const p=path.join(dir,'seo.lock.json'), data=JSON.parse(fs.readFileSync(p,'utf8'));
  data.ref='main';fs.writeFileSync(p,JSON.stringify(data));assert.notEqual(run().status,0);
}));
test('a requested different SHA cannot be silently ignored',()=>fixture((_dir,run)=>{
  assert.notEqual(run({SEO_REF:'0'.repeat(40)}).status,0);
}));
test('a symlink cannot replace the committed artifact',()=>fixture((dir,run)=>{
  const p=path.join(dir,'data/shared-seo.json');fs.renameSync(p,p+'.old');fs.symlinkSync(p+'.old',p);
  assert.notEqual(run().status,0);
}));
