/** The documentation site does not expose a hosted A2A execution service. */
export function GET(): Response {
  return Response.json({
    error: 'a2a_service_not_hosted',
    message: 'This host publishes Bernstein documentation. A2A task execution belongs to an operator-managed Bernstein installation.',
    mcp: 'https://mcp.bernstein.run/mcp',
    documentation: 'https://docs.bernstein.run/',
  }, {
    status: 404,
    headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, follow' },
  });
}
