import { test } from 'node:test';
import assert from 'node:assert/strict';
import { askDeepWiki } from '../public/deepwiki-mcp.mjs';

const version = '2025-06-18';
const repo = 'sipyourdrink-ltd/bernstein';
const rpc = (id: number, result: unknown) => ({ jsonrpc: '2.0', id, result });
const hello = () => Response.json(rpc(1, { protocolVersion: version, capabilities: { tools: {} } }));
const notified = () => new Response(null, { status: 202 });
const sse = (body: BodyInit) => new Response(body, { headers: { 'content-type': 'text/event-stream; charset=utf-8' } });

async function exchange(replies: Response[], question = 'Where do I start?', signal?: AbortSignal) {
  const original = globalThis.fetch;
  const requests: Request[] = [];
  const expected = replies.length;
  globalThis.fetch = async (url, options) => {
    requests.push(new Request(url, options));
    const response = replies.shift();
    assert.ok(response, 'No extra requests');
    return response;
  };
  try {
    const answer = await askDeepWiki(question, signal);
    return { answer, requests };
  } finally {
    globalThis.fetch = original;
    assert.equal(requests.length, expected, 'Only the expected requests should reach the transport');
  }
}

test('single, anonymous, explicit repository question, using only the current text', async () => {
  const result = { structuredContent: { result: 'Read the docs.' }, content: [{ type: 'text', text: 'duplicate' }] };
  const { answer, requests } = await exchange([hello(), notified(), Response.json(rpc(2, result))], '  What is this? ');
  assert.deepEqual(answer, { text: 'Read the docs.', sources: [] });
  assert.equal(requests.length, 3);
  const messages = await Promise.all(requests.map(async request => {
    assert.equal(request.url, 'https://mcp.deepwiki.com/mcp');
    assert.equal(request.method, 'POST');
    assert.equal(request.credentials, 'omit');
    assert.equal(request.redirect, 'error');
    assert.equal(request.cache, 'no-store');
    assert.equal(request.keepalive, false);
    assert.equal(request.referrerPolicy, 'no-referrer');
    assert.equal(request.headers.get('Accept'), 'application/json, text/event-stream');
    assert.equal(request.headers.get('Content-Type'), 'application/json');
    assert.equal(request.headers.get('Authorization'), null);
    return request.json();
  }));
  assert.equal(messages[0].method, 'initialize');
  assert.equal(messages[0].params.protocolVersion, version);
  assert.equal(requests[0].headers.get('MCP-Protocol-Version'), null);
  assert.equal(requests[1].headers.get('MCP-Protocol-Version'), version);
  assert.equal(requests[2].headers.get('MCP-Protocol-Version'), version);
  assert.deepEqual(messages[1], { jsonrpc: '2.0', method: 'notifications/initialized', params: {} });
  assert.deepEqual(messages[2], {
    jsonrpc: '2.0', id: 2, method: 'tools/call',
    params: { name: 'ask_wiki_question', arguments: { repoName: repo, question: 'What is this?' } },
  });
});

test('chunked UTF-8, SSE pings, other IDs, progress and source mapping, including an open stream', async () => {
  const init = sse('event: message\r\ndata: ' + await hello().text() + '\r\n\r\n');
  const text = [
    '## **Getting started**', 'Пример. <cite start="2.1" />', 'Next. <cite start="3"></cite>',
    'Unknown. <cite start="4"/>', 'Malformed. <cite x', '', 'Wiki pages you might want to explore:',
    '- [Start (' + repo + ')](/wiki/' + repo + '#2.1)',
    '- [Duplicate](/wiki/' + repo + '#2.1)',
    '- [Guide](https://deepwiki.com/' + repo + '/3-guide#3)',
    '- [Offsite](https://deepwiki.com.example.net/' + repo + ')',
    '- [Network path](//other.example/' + repo + ')',
    '- [HTTP](http://deepwiki.com/' + repo + ')',
    '- [Other](/wiki/another/repo#4)',
    '- [Wrong repo](/wiki/' + repo + '-other#2)',
    '- [Invalid path](/wiki/' + repo + '/..)',
    '- [Unexpected suffix](/wiki/' + repo + '?q=example)',
    '- [Invalid scheme](javascript:void(0))',
    'View this search on DeepWiki: https://deepwiki.com/search/example',
  ].join('\n');
  const result = JSON.stringify(rpc(2, { content: [{ type: 'text', text }], isError: false }));
  const data = [
    ': ping', 'data: {"jsonrpc":"2.0","method":"notifications/message"}',
    'data: ' + JSON.stringify(rpc(7, {})), 'event: message\r\ndata: ' + result, '',
  ].join('\r\n\r\n');
  let cancelled = false;
  const stream = new ReadableStream({
    start(controller) {
      for (const byte of new TextEncoder().encode(data)) controller.enqueue(Uint8Array.of(byte));
    },
    cancel() { cancelled = true; },
  });
  const { answer } = await exchange([init, notified(), sse(stream)]);
  assert.ok(cancelled);
  assert.equal(answer.text, 'Getting started\nПример. [1]\nNext. [2]\nUnknown.\nMalformed.');
  assert.deepEqual(answer.sources, [
    { title: 'Start', url: 'https://deepwiki.com/wiki/' + repo + '#2.1' },
    { title: 'Guide', url: 'https://deepwiki.com/' + repo + '/3-guide#3' },
  ]);
});

test('invalid questions and a pre-cancelled request do not connect', async () => {
  for (const value of [' ', 'x'.repeat(501)]) await assert.rejects(exchange([], value), /invalid-question/);
  await assert.rejects(exchange([], 'Question', AbortSignal.abort()), { name: 'AbortError' });
});

test('no retries or question sent after rate limit, handshake error or unsupported protocol', async () => {
  await assert.rejects(exchange([new Response(null, { status: 429 })]), /^Error: rate-limit$/);
  await assert.rejects(exchange([hello(), new Response(null, { status: 403 })]), /^Error: unavailable$/);
  await assert.rejects(exchange([Response.json(rpc(1, { protocolVersion: 'other' }))]), /^Error: unavailable$/);
});

test('failed, empty, malformed, oversized and unrelated replies are never shown to visitors', async () => {
  const responses = [
    Response.json({ jsonrpc: '2.0', id: 2, error: { message: 'Question echoed here' } }),
    Response.json(rpc(2, { isError: true, content: [{ type: 'text', text: 'Provider diagnostic' }] })),
    Response.json(rpc(2, { structuredContent: { result: '   ' } })),
    Response.json(rpc(4, { structuredContent: { result: 'Other response' } })),
    Response.json(rpc(2, { structuredContent: { result: 'x'.repeat(32769) } })),
    sse('data: not-json\n\n'),
    sse(': ' + 'x'.repeat(262144) + '\n\n'),
    new Response('Unexpected response'),
  ];
  for (const response of responses) {
    await assert.rejects(exchange([hello(), notified(), response]), /^Error: unavailable$/);
  }
});

test('the caller can cancel a pending provider request without retrying it', async () => {
  const original = globalThis.fetch;
  const controller = new AbortController();
  let calls = 0;
  let cancelled = false;
  globalThis.fetch = async (_, options) => {
    calls++;
    if (calls === 1) return hello();
    if (calls === 2) return notified();
    controller.abort();
    cancelled = !!options?.signal?.aborted;
    throw new Error('Request ended');
  };
  try {
    await assert.rejects(askDeepWiki('How do I install?', controller.signal), { name: 'AbortError' });
    assert.equal(calls, 3);
    assert.ok(cancelled);
  } finally {
    globalThis.fetch = original;
  }
});
