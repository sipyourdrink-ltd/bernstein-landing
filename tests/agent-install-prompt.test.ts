import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AGENT_INSTALL_PROMPT } from '../lib/agent-install-prompt.ts';

// Keep the public repo self-contained. Update the digest only when the guide
// changes. Point BERNSTEIN_INSTALL_GUIDE at its Markdown for a live cross-check.
test('agent setup text matches the docs, including line breaks', () => {
  const digest = createHash('sha256').update(AGENT_INSTALL_PROMPT).digest('hex');
  assert.equal(digest, '7436d8abf9ed1233e89f73c572f7a9b67a95479daeb219cf6e09c688c22fc0da');
  const guide = process.env.BERNSTEIN_INSTALL_GUIDE;
  if (guide) {
    const text = readFileSync(guide, 'utf8').split(/^## Ask your agent$/m)[1]?.split(/^## /m)[0];
    const prompt = text?.match(/^```text\n([\s\S]*?)^```/m)?.[1];
    assert.equal(AGENT_INSTALL_PROMPT, prompt);
  }
});
