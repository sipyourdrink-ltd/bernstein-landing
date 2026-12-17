/** Only the deployment carrying the host-supplied docs-QA route opts in. */
export function hostedDocsA2aEnabled(): boolean {
  return process.env.BERNSTEIN_DOCS_A2A_ENABLED === '1'
    && Boolean(process.env.AI_GATEWAY_URL || process.env.OPENROUTER_API_KEY);
}
