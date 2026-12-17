/**
 * /.well-known/mcp.json - SEP-2127 / MCP Server Card discovery endpoint.
 *
 * Advertises the live anonymous Streamable HTTP verifier endpoint at
 * `https://mcp.bernstein.run/mcp` under `remotes` and documents the full
 * locally-installed stdio server (`bernstein mcp`) under `_meta` without
 * bare loopback URLs.
 */
import { BERNSTEIN_VERSION } from '../../../lib/version.ts';
import { MCP_WORKER_VERSION } from '../../../lib/mcp-worker-version.ts';

const SERVER_CARD = {
  $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
  name: 'run.bernstein/bernstein',
  title: 'Bernstein Receipt Verifier',
  // The Worker's serverInfo pins the bundled verifier/data release. The
  // independently installed orchestration CLI has its own version below.
  version: MCP_WORKER_VERSION,
  description:
    'Read-only verification of Bernstein receipts, audit chains, and trust records.',
  websiteUrl: 'https://bernstein.run',
  repository: {
    url: 'https://github.com/sipyourdrink-ltd/bernstein-mcp',
    source: 'github',
  },
  remotes: [
    {
      type: 'streamable-http',
      url: 'https://mcp.bernstein.run/mcp',
      supportedProtocolVersions: ['2026-07-28', '2025-11-25', '2025-06-18', '2025-03-26'],
    },
  ],
  _meta: {
    'run.bernstein/stdio': {
      version: BERNSTEIN_VERSION,
      install: 'pipx install bernstein',
      command: 'bernstein',
      args: ['mcp'],
      fullSpecUrl: 'https://bernstein.run/mcp-server.json',
    },
  },
};

export function GET(): Response {
  return new Response(`${JSON.stringify(SERVER_CARD, null, 2)}\n`, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
      'X-Robots-Tag': 'noindex, follow',
    },
  });
}
