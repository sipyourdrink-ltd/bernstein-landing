import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GET as agentCardGET } from '../app/.well-known/agent-card.json/route.ts';
import { GET as mcpGET } from '../app/.well-known/mcp.json/route.ts';
import { GET as legacyCardGET } from '../app/.well-known/mcp/server-card.json/route.ts';
import { DISCOVERY_DOCUMENTS } from '../lib/machine-surfaces.ts';
import { buildAiDiscoveryLinkHeader } from '../lib/markdown-negotiation.ts';

test('the documentation host does not advertise an unavailable A2A execution service', async () => {
  const response = agentCardGET();
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(body.error, 'a2a_service_not_hosted');
  assert.equal(body.mcp, 'https://mcp.bernstein.run/mcp');
  assert.equal(body.supportedInterfaces, undefined);
  assert.equal(body.url, undefined);
  assert.ok(!DISCOVERY_DOCUMENTS.some((doc) => doc.path === '/.well-known/agent-card.json'));
  assert.doesNotMatch(buildAiDiscoveryLinkHeader(), /rel="agent-card"/);
});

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
