/* /agents.txt - agent-discovery descriptor (agents.txt convention).
 *
 * Middleware DISCOVERY_PATHS and the next.config.mjs header overrides
 * both provisioned this path from day one, but no route or public file
 * ever existed, so the advertised URL 404ed. The body mirrors the
 * docs/agents.txt the bernstein repo ships, plus pointers to the richer
 * machine surfaces this site already serves.
 */
import {
  PROJECT_CATEGORIES,
  PROJECT_DESCRIPTION,
  PROJECT_TAGS,
} from '@/lib/project-description';

const CONTENT = `User-agent: *
Name: Bernstein
Description: ${PROJECT_DESCRIPTION}
Status: beta (solo-maintained; pin the version you depend on)
Homepage: https://bernstein.run
Repository: https://github.com/sipyourdrink-ltd/bernstein
Package: https://pypi.org/project/bernstein/
Documentation: https://docs.bernstein.run/
API: https://docs.bernstein.run/en/latest/reference/openapi-reference/
Author: Alex Chernysh <https://alexchernysh.com>
Author-X: https://x.com/alex_chernysh
License: Apache-2.0
Category: ${PROJECT_CATEGORIES.join(', ')}
Tags: ${PROJECT_TAGS.join(', ')}

# Machine-readable surfaces on this host
API-catalog: https://bernstein.run/.well-known/api-catalog
AI-catalog (SEP-2127): https://bernstein.run/.well-known/ai-catalog.json
MCP-card (SEP-1649): https://bernstein.run/.well-known/mcp.json
Skills-index: https://bernstein.run/.well-known/skills.json
Agent-skills: https://bernstein.run/.well-known/agent-skills/index.json
LLM-summary: https://bernstein.run/llms.txt
LLM-compact-context: https://bernstein.run/llms-ctx.txt
LLM-full-reference: https://bernstein.run/llms-full.txt
AI-descriptor: https://bernstein.run/ai.txt
Authentication: https://bernstein.run/auth.md
Agent-guide: https://bernstein.run/AGENTS.md
Agent-card (A2A): https://bernstein.run/.well-known/agent-card.json
MCP-server-card: https://bernstein.run/.well-known/mcp/server-card.json
MCP-tools-manifest: https://bernstein.run/mcp-server.json
Failure-taxonomy-schema: https://bernstein.run/spec/agent-failure-taxonomy/v0.1.json
OpenAPI: https://bernstein.run/openapi.yaml
`;

export function GET() {
  return new Response(CONTENT, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
