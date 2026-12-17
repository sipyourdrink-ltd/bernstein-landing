import { hostedDocsA2aEnabled } from '../../../lib/hosted-docs-a2a.ts';

export const dynamic = 'force-dynamic';

/** A2A 1.0 describes the hosted docs assistant, not the local orchestrator. */
export function GET(): Response {
  if (hostedDocsA2aEnabled()) {
    return Response.json({
      name: 'Bernstein Docs Assistant',
      description: 'Answers questions about Bernstein documentation and blog posts with cited sources.',
      version: '1.0.0',
      documentationUrl: 'https://docs.bernstein.run/',
      supportedInterfaces: [{
        url: 'https://bernstein.run/api/a2a',
        protocolBinding: 'JSONRPC',
        protocolVersion: '1.0',
      }],
      capabilities: { streaming: false, pushNotifications: false, extendedAgentCard: false },
      defaultInputModes: ['text/plain'],
      defaultOutputModes: ['text/plain'],
      skills: [{
        id: 'docs-ask',
        name: 'Bernstein documentation questions',
        description: 'Answers from the documentation and blog through the hosted retrieval service. Returns a message; does not execute orchestration tasks.',
        tags: ['documentation', 'questions', 'citations'],
        examples: ['How do I verify a Bernstein execution receipt?'],
      }],
    }, { headers: { 'Cache-Control': 'public, max-age=60', 'X-Robots-Tag': 'noindex, follow' } });
  }
  return Response.json({
    error: 'a2a_service_not_hosted',
    message: 'The hosted docs assistant is not enabled on this deployment. A2A task execution belongs to an operator-managed Bernstein installation.',
    mcp: 'https://mcp.bernstein.run/mcp',
    documentation: 'https://docs.bernstein.run/',
  }, {
    status: 404,
    headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, follow' },
  });
}
