import assert from 'node:assert/strict';
import test from 'node:test';
import { GET, POST } from '../app/api/csp-report/route.ts';

async function capture(payload: unknown, contentType: string) {
  const messages: unknown[][] = [];
  const warn = console.warn;
  console.warn = (...args: unknown[]) => { messages.push(args); };
  try {
    const response = await POST(new Request('https://bernstein.run/api/csp-report', {
      method: 'POST', headers: { 'content-type': contentType, 'x-forwarded-for': '203.0.113.45', 'user-agent': 'synthetic_private_marker' }, body: JSON.stringify(payload),
    }));
    assert.equal(response.status, 204);
    assert.equal(await response.text(), '');
    assert.ok(!JSON.stringify(messages).includes('203.0.113.45'));
    return messages;
  } finally { console.warn = warn; }
}

test('legacy reports retain useful categories but no raw URLs, sample or identifiers', async () => {
  const secret = 'synthetic_private_marker';
  const messages = await capture({ 'csp-report': {
    'effective-directive': 'script-src-elem', 'blocked-uri': 'inline',
    'document-uri': `https://user:${secret}@bernstein.run/ru/privacy?x=${secret}#${secret}`,
    disposition: 'enforce', 'source-file': `https://outside.invalid/private/${secret}?x=${secret}`,
    'line-number': 123, 'script-sample': secret,
  } }, 'application/csp-report');
  assert.equal(messages.length, 1);
  assert.equal(messages[0][0], '[csp-report]');
  const result = JSON.parse(String(messages[0][1]));
  assert.deepEqual(result, { directive: 'script-src-elem', blocked: 'inline', document: 'self:/privacy', disposition: 'enforce', sourceFile: 'external' });
  assert.ok(!JSON.stringify(messages).includes(secret));
});

test('Reporting API batches keep one log per violation and classify unsafe inputs', async () => {
  const secret = 'synthetic_private_marker';
  const messages = await capture([
    { type: 'csp-violation', body: {
      effectiveDirective: 'connect-src', blockedURL: `https://external.invalid/${secret}?q=${secret}#${secret}`,
      documentURL: `https://bernstein.run/blog/${secret}?q=${secret}#${secret}`,
      disposition: 'report', sourceFile: `https://bernstein.run/${secret}?q=${secret}`,
      sample: secret, lineNumber: 44,
    } },
    { type: 'csp-violation', body: {
      effectiveDirective: secret, blockedURL: `data:text/plain,${secret}`,
      documentURL: `blob:https://bernstein.run/${secret}`,
      disposition: secret, sourceFile: `javascript:${secret}`, sample: secret,
    } },
    { type: 'intervention', body: { sample: secret } },
  ], 'application/reports+json');
  assert.equal(messages.length, 2);
  assert.deepEqual(JSON.parse(String(messages[0][1])), { directive: 'connect-src', blocked: 'external', document: 'self:/blog', disposition: 'report', sourceFile: 'self:/other' });
  assert.deepEqual(JSON.parse(String(messages[1][1])), { directive: 'other', blocked: 'other', document: 'other', disposition: 'other', sourceFile: 'other' });
  assert.ok(messages.every(message => message[0] === '[csp-report]'));
  assert.ok(!JSON.stringify(messages).includes(secret));
});

test('unsupported and oversized reports retain existing response behavior', async () => {
  assert.equal((await POST(new Request('https://bernstein.run/api/csp-report', {method:'POST', headers:{'content-type':'text/plain'}, body:'x'}))).status, 204);
  assert.equal((await POST(new Request('https://bernstein.run/api/csp-report', {method:'POST', headers:{'content-type':'application/json','content-length':'32769'}, body:'{}'}))).status, 204);
  const get = await GET();
  assert.equal(get.status, 405);
  assert.equal(get.headers.get('allow'), 'POST');
});
