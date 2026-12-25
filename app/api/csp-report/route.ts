/**
 * POST /api/csp-report - collector for Content-Security-Policy violations.
 *
 * The CSP in `next.config.mjs` now carries `report-uri /api/csp-report`
 * and `report-to csp-endpoint`; this route is the sink both directives
 * point at. Before it existed the policy declared source lists and
 * nothing else, so a blocked resource - or a regression in one of the
 * source lists - produced no signal anywhere. The point of this route
 * is that a violation becomes a line in the container log an operator
 * can grep, nothing more.
 *
 * Two wire formats arrive here and both are normalised to one shape:
 *
 *   1. `report-uri`, Content-Type `application/csp-report`. A single
 *      object under a `csp-report` key with kebab-case fields. Legacy,
 *      but the only mechanism Firefox and Safari implement.
 *   2. `report-to` / Reporting API, Content-Type
 *      `application/reports+json`. An ARRAY of envelopes, each with a
 *      `type` and a camelCase `body`. Chrome takes this path and
 *      batches, so one POST can carry several violations.
 *
 * Hardening, in order of how much it matters:
 *
 *   - The endpoint is unauthenticated by construction (browsers send
 *     these without credentials), so everything below assumes the body
 *     is hostile. It is parsed, reduced to fixed categories, and never
 *     echoed back.
 *   - Per-IP rate limit. A single page load can emit a burst of
 *     violations and a script can emit an unbounded one; the cap keeps
 *     either from filling the disk. Denied requests are dropped
 *     silently rather than answered with 429 - a browser will not act
 *     on the status and telling a flooder it hit a limit is free
 *     information.
 *   - Body size cap, enforced on Content-Length and again while
 *     reading, because Content-Length is attacker-controlled.
 *   - Log only fixed directive, disposition, resource-kind, and route
 *     categories. Never log report text, URLs, samples, or identifiers.
 *
 * The response is always 204 with no body. There is no useful failure
 * mode to report to a browser's reporting agent, and a uniform reply
 * means a prober learns nothing from the status code.
 */
import { makeRateLimiter } from '../../../lib/rate-limit.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Largest body we will read, in bytes. Real reports are ~1 KB. */
const MAX_BODY_BYTES = 32 * 1024;

/** Most violation reports logged per IP per window. */
const REPORTS_PER_WINDOW = 60;
const WINDOW_MS = 10 * 60 * 1000;

/* Route-local limiter: CSP report volume must never eat into the
   assistant's budget, and vice versa. */
const reportRateLimiter = makeRateLimiter({
  limit: REPORTS_PER_WINDOW,
  windowMs: WINDOW_MS,
});

const ACCEPTED_TYPES = [
  'application/csp-report',
  'application/reports+json',
  'application/json',
];

const NO_CONTENT: ResponseInit = {
  status: 204,
  headers: { 'Cache-Control': 'no-store' },
};

/** Cloudflare stamps `cf-connecting-ip` on every edge hit. */
function clientIp(headers: Headers): string | null {
  const cf = headers.get('cf-connecting-ip');
  if (cf) return cf;
  const xff = headers.get('x-forwarded-for');
  return xff ? xff.split(',')[0]?.trim() ?? null : null;
}

const DIRECTIVES = new Set([
  'default-src', 'base-uri', 'child-src', 'connect-src', 'font-src',
  'form-action', 'frame-ancestors', 'frame-src', 'img-src', 'manifest-src',
  'media-src', 'object-src', 'script-src', 'script-src-elem', 'script-src-attr',
  'style-src', 'style-src-elem', 'style-src-attr', 'worker-src',
  'report-uri', 'report-to', 'trusted-types', 'require-trusted-types-for',
]);
const ROUTES = new Set([
  '/', '/ru', '/hi', '/zh-hans', '/privacy', '/terms', '/about', '/built-with',
  '/cli-quickstart', '/cost', '/sponsors', '/third-party-notices',
  '/spec-driven', '/spec/agent-failure-taxonomy/v0.1', '/tools/agent-md-bench',
  '/docs/cli', '/blog', '/q', '/404',
]);

function directive(value: unknown): string {
  if (typeof value !== 'string') return 'other';
  const token = value.trim().split(/\s+/, 1)[0]?.toLowerCase() ?? '';
  return DIRECTIVES.has(token) ? token : 'other';
}

function disposition(value: unknown): string {
  return value === 'enforce' || value === 'report' ? value : 'other';
}

/** Only return fixed categories, never any part of the supplied URL. */
function resource(value: unknown): string {
  if (typeof value !== 'string' || !value) return 'other';
  if (value === 'inline' || value === 'eval') return value;
  try {
    const url = new URL(value, 'https://bernstein.run');
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return 'other';
    if (url.origin !== 'https://bernstein.run') return 'external';
    let path = url.pathname;
    if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
    if (['/ru/privacy', '/hi/privacy', '/zh-hans/privacy'].includes(path)) return 'self:/privacy';
    if (path.startsWith('/blog/')) return 'self:/blog';
    if (path.startsWith('/q/')) return 'self:/q';
    return ROUTES.has(path) ? `self:${path}` : 'self:/other';
  } catch {
    return 'other';
  }
}

/** Accept both reporting formats but log fixed categories only. */
function summarise(body: Record<string, unknown>) {
  const pick = (...keys: string[]): unknown => {
    for (const key of keys) if (body[key] !== undefined && body[key] !== null) return body[key];
    return undefined;
  };
  return {
    directive: directive(pick('effectiveDirective', 'effective-directive', 'violatedDirective', 'violated-directive')),
    blocked: resource(pick('blockedURL', 'blocked-uri')),
    document: resource(pick('documentURL', 'document-uri')),
    disposition: disposition(pick('disposition')),
    sourceFile: resource(pick('sourceFile', 'source-file')),
  };
}

/**
 * Pull every CSP violation body out of a parsed payload, whichever of
 * the two formats it is. Returns an empty list for anything else -
 * a Reporting API POST can carry deprecation or intervention reports
 * that are not our business.
 */
function extractViolations(parsed: unknown): Record<string, unknown>[] {
  if (Array.isArray(parsed)) {
    const out: Record<string, unknown>[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const envelope = entry as Record<string, unknown>;
      if (envelope.type !== 'csp-violation') continue;
      if (envelope.body && typeof envelope.body === 'object') {
        out.push(envelope.body as Record<string, unknown>);
      }
    }
    return out;
  }
  if (parsed && typeof parsed === 'object') {
    const legacy = (parsed as Record<string, unknown>)['csp-report'];
    if (legacy && typeof legacy === 'object') {
      return [legacy as Record<string, unknown>];
    }
  }
  return [];
}

export async function POST(request: Request): Promise<Response> {
  if (!reportRateLimiter.check(clientIp(request.headers)).allowed) {
    return new Response(null, NO_CONTENT);
  }

  const contentType = (request.headers.get('content-type') ?? '').split(';')[0]!.trim().toLowerCase();
  if (!ACCEPTED_TYPES.includes(contentType)) {
    return new Response(null, NO_CONTENT);
  }

  const declaredLength = Number.parseInt(request.headers.get('content-length') ?? '', 10);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return new Response(null, NO_CONTENT);
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return new Response(null, NO_CONTENT);
  }
  /* Content-Length is a claim, not a measurement. Check the real size. */
  if (raw.length > MAX_BODY_BYTES) {
    return new Response(null, NO_CONTENT);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return new Response(null, NO_CONTENT);
  }

  for (const violation of extractViolations(parsed)) {
    console.warn('[csp-report]', JSON.stringify(summarise(violation)));
  }

  return new Response(null, NO_CONTENT);
}

/**
 * Defensive 405 for non-POST - same shape as the other internal routes,
 * so an operator tailing the log sees one pattern.
 */
export async function GET(): Promise<Response> {
  return new Response('use POST', { status: 405, headers: { Allow: 'POST' } });
}
