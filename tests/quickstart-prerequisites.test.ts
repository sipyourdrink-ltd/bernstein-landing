import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../app/cli-quickstart/page.tsx', import.meta.url),'utf8');
const markdown = fs.readFileSync(new URL('../lib/markdown-view.ts', import.meta.url),'utf8')
  .split("'cli-quickstart': `")[1].split("'spec-driven': `")[0];

test('quickstart HTML and Markdown state the same prerequisites before execution', () => {
  for (const source of [html,markdown]) {
    assert.match(source,/before you run/);
    assert.match(source,/Python 3\.12\+/);
    assert.match(source,/does not install or authenticate/);
    assert.match(source,/possible usage charges/);
    assert.match(source,/https:\/\/docs\.bernstein\.run\/en\/latest\/getting-started\/install\//);
    assert.doesNotMatch(source,/verified.*run in five minutes|Five minutes from a clean checkout/i);
  }
});
