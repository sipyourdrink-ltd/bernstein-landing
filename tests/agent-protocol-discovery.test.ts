import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GET as agentCardGET } from '../app/.well-known/agent-card.json/route.ts';
import { GET as mcpGET } from '../app/.well-known/mcp.json/route.ts';
import { GET as legacyCardGET } from '../app/.well-known/mcp/server-card.json/route.ts';
import { DISCOVERY_DOCUMENTS, servedDiscoveryDocuments, servedEndpoints } from '../lib/machine-surfaces.ts';
import { buildAiDiscoveryLinkHeader } from '../lib/markdown-negotiation.ts';
import { GET as catalogGET } from '../app/.well-known/api-catalog/route.ts';

async function withHostedDocs(enabled: boolean, configured: boolean, run: () => Promise<void>) {
  const keys = ['BERNSTEIN_DOCS_A2A_ENABLED', 'AI_GATEWAY_URL', 'OPENROUTER_API_KEY'] as const;
  const before = keys.map((key) => process.env[key]);
  process.env.BERNSTEIN_DOCS_A2A_ENABLED = enabled ? '1' : '0';
  delete process.env.OPENROUTER_API_KEY;
  if (configured) process.env.AI_GATEWAY_URL = 'http://mock.invalid';
  else delete process.env.AI_GATEWAY_URL;
  try { await run(); } finally {
    keys.forEach((key, i) => {
      if (before[i] === undefined) delete process.env[key];
      else process.env[key] = before[i];
    });
  }
}

test('a plain documentation checkout does not advertise an A2A service', async () => withHostedDocs(false, true, async () => {
  const response = agentCardGET();
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(body.error, 'a2a_service_not_hosted');
  assert.equal(body.mcp, 'https://mcp.bernstein.run/mcp');
  assert.equal(body.supportedInterfaces, undefined);
  assert.equal(body.url, undefined);
  assert.ok(!DISCOVERY_DOCUMENTS.some((doc) => doc.path === '/.well-known/agent-card.json'));
  assert.doesNotMatch(buildAiDiscoveryLinkHeader(), /rel="agent-card"/);
  assert.ok(!servedEndpoints().some((endpoint) => endpoint.path === '/api/a2a'));
}));

test('the docs assistant flag requires a configured retrieval service', async () => withHostedDocs(true, false, async () => {
  assert.equal(agentCardGET().status, 404);
  assert.ok(!servedDiscoveryDocuments().some((doc) => doc.path === '/.well-known/agent-card.json'));
  assert.ok(!servedEndpoints().some((endpoint) => endpoint.path === '/api/a2a'));
  assert.doesNotMatch(buildAiDiscoveryLinkHeader(), /rel="agent-card"/);
}));

test('the enabled docs assistant card and catalogs describe the same A2A 1.0 service', async () => withHostedDocs(true, true, async () => {
  const response = agentCardGET();
  assert.equal(response.status, 200);
  const card = await response.json();
  assert.equal(card.name, 'Bernstein Docs Assistant');
  assert.deepEqual(card.supportedInterfaces, [{
    url: 'https://bernstein.run/api/a2a', protocolBinding: 'JSONRPC', protocolVersion: '1.0',
  }]);
  assert.deepEqual(card.capabilities, { streaming: false, pushNotifications: false, extendedAgentCard: false });
  assert.deepEqual(card.skills.map((skill: { id: string }) => skill.id), ['docs-ask']);
  assert.deepEqual(card.defaultInputModes, ['text/plain']);
  assert.deepEqual(card.defaultOutputModes, ['text/plain']);
  assert.equal(card.protocolVersion, undefined);
  assert.equal(card.url, undefined);
  assert.match(buildAiDiscoveryLinkHeader(), /agent-card.json>; rel="agent-card"/);
  const catalog = await catalogGET().json();
  const endpoint = catalog.linkset.find((entry: { anchor: string }) => entry.anchor === 'https://bernstein.run/api/a2a');
  assert.ok(endpoint['service-desc'].some((link: { href: string }) => link.href.endsWith('/.well-known/agent-card.json')));
}));

test('the hosted MCP discovery lists modern and retained legacy protocol revisions', async () => {
  const card = await mcpGET().json();
  assert.equal(card.version, 'v3.19.2');
  assert.match(card.repository.url, /bernstein-mcp$/);
  assert.match(card.description, /Read-only verification/);
  assert.equal(card.remotes[0].url, 'https://mcp.bernstein.run/mcp');
  assert.deepEqual(card.remotes[0].supportedProtocolVersions,
    ['2026-07-28', '2025-11-25', '2025-06-18', '2025-03-26']);
});

test('the compatibility card URL serves the same current schema and remote capabilities', async () => {
  const card = await mcpGET().json();
  assert.deepEqual(await legacyCardGET().json(), card);
  assert.equal(card.$schema, 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json');
  assert.ok(card.description.length <= 100);
});
