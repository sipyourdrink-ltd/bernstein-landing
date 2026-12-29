// One anonymous MCP exchange per explicit question. No session, history or relay.
const endpoint = 'https://mcp.deepwiki.com/mcp';
const repoName = 'sipyourdrink-ltd/bernstein';
const protocolVersion = '2025-06-18';
const maxBytes = 256 * 1024;

function unavailable() {
  return new Error('unavailable');
}

function rpcResult(raw, id) {
  const message = JSON.parse(raw);
  // Streaming replies can include progress notifications before the actual result.
  if (message?.jsonrpc !== '2.0' || message.id !== id) return;
  if ('error' in message || !message.result || message.result.isError) throw unavailable();
  return message.result;
}

async function readResult(response, id) {
  const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (type !== 'application/json' && type !== 'text/event-stream') {
    void response.body?.cancel().catch(() => {});
    throw unavailable();
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let buffer = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      bytes += value?.byteLength ?? 0;
      if (bytes > maxBytes) throw unavailable();
      buffer += decoder.decode(value, { stream: !done });
      if (type === 'text/event-stream') {
        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = done ? '' : frames.pop();
        for (const frame of frames) {
          const data = frame.split(/\r?\n/).filter(line => line.startsWith('data:'))
            .map(line => line.slice(5)).join('\n');
          if (!data.trim()) continue;
          const result = rpcResult(data, id);
          if (result) return result;
        }
      }
      if (done) break;
    }
    if (type === 'application/json') return rpcResult(buffer, id);
    throw unavailable();
  } finally {
    // A server may leave the event stream open even after the matching reply.
    void reader.cancel().catch(() => {});
  }
}

async function send(method, params, id, signal) {
  signal.throwIfAborted();
  const response = await fetch(endpoint, {
    method: 'POST',
    mode: 'cors',
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    keepalive: false,
    signal,
    headers: {
      Accept: 'application/json, text/event-stream',
      'Content-Type': 'application/json',
      ...(method !== 'initialize' && { 'MCP-Protocol-Version': protocolVersion }),
    },
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
  });
  if (!response.ok || id === undefined || response.headers.has('mcp-session-id')) {
    void response.body?.cancel().catch(() => {});
    if (response.status === 429) throw new Error('rate-limit');
    if (id === undefined && response.status === 202) return;
    throw unavailable();
  }
  return readResult(response, id);
}

// Only the repository's own wiki links are returned as clickable sources.
// The caller displays all other content, including code examples, as plain text.
function formatAnswer(raw) {
  if (typeof raw !== 'string' || raw.length > 32768) throw unavailable();
  const [body, tail = ''] = raw.replace(/\r\n?/g, '\n')
    .split(/^[ \t]*(?:Wiki pages you might want to explore:|View this search on DeepWiki:)/im);
  const sources = [];
  const anchors = new Map();
  for (const match of tail.matchAll(/\[([^\]\n]{1,200})\]\(([^)\s]{1,512})\)/g)) {
    const [, label, href] = match;
    const title = label.replace('(' + repoName + ')', '').trim();
    if (!title || href.startsWith('//') || !/^(?:https:\/\/deepwiki\.com)?\/[\w./-]+(?:#[\w.-]+)?$/.test(href)) continue;
    const url = new URL(href, 'https://deepwiki.com');
    if (url.origin !== 'https://deepwiki.com') continue;
    const path = url.pathname.replace(/^\/wiki\//, '/');
    if (path !== '/' + repoName && !path.startsWith('/' + repoName + '/')) continue;
    if (sources.some(source => source.url === url.href)) continue;
    sources.push({ title, url: url.href });
    if (url.hash) anchors.set(url.hash.slice(1), sources.length);
    if (sources.length === 10) break;
  }
  const text = body
    .replace(/<\/?cite\b([^<>\n]*)(?:>|$)/gim, (_, attrs) => {
      const n = anchors.get(/\bstart=["']([^"']+)["']/.exec(attrs)?.[1]);
      return n ? '[' + n + ']' : '';
    })
    .replace(/^#{1,6} +/gm, '')
    .replace(/\*\*([^*\n]+)\*\*/g, '$1')
    .replace(/\[([^\]\n]{1,200})\]\([^)\n]{1,1024}\)/g, '$1')
    .split('\n').map(line => line.trimEnd()).join('\n')
    .trim();
  if (!text) throw unavailable();
  return { text, sources };
}

/**
 * @param {string} question
 * @param {AbortSignal} [signal]
 * @returns {Promise<{text: string, sources: {title: string, url: string}[]}>}
 */
export async function askDeepWiki(question, signal) {
  if (typeof question !== 'string' || !question.trim() || question.length > 500) {
    throw new Error('invalid-question');
  }
  const timeout = AbortSignal.timeout(45000);
  const stop = signal ? AbortSignal.any([signal, timeout]) : timeout;
  try {
    const hello = await send('initialize', {
      protocolVersion, capabilities: {}, clientInfo: { name: 'bernstein.run', version: '1.0' },
    }, 1, stop);
    if (hello?.protocolVersion !== protocolVersion || !hello.capabilities?.tools) throw unavailable();
    await send('notifications/initialized', {}, undefined, stop);
    const answer = await send('tools/call', {
      name: 'ask_wiki_question', arguments: { repoName, question: question.trim() },
    }, 2, stop);
    stop.throwIfAborted();
    const raw = answer.structuredContent?.result ??
      answer.content?.filter(c => c.type === 'text' && typeof c.text === 'string').map(c => c.text).join('\n');
    return formatAnswer(raw);
  } catch (error) {
    stop.throwIfAborted();
    if (error?.message === 'rate-limit') throw error;
    // Do not expose provider payloads, question text or processing IDs on failure.
    throw unavailable();
  }
}
