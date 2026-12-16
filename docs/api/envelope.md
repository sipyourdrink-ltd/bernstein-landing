# API response envelope

The [JSON response helpers](../../lib/api/errors.ts) use a shared envelope.
Some [GET handlers](#top-level-json-responses) return their fields directly.

## Success and error envelope

The envelope has two shapes.

```ts
type ApiSuccess<T> = { ok: true; data?: T };
type ApiError = {
  ok: false;
  error: { code: string; message: string; details?: unknown[] };
};
```

- In an envelope, `ok` distinguishes success from error.
- `error.code` is `SCREAMING_SNAKE` and stable.
- `error.message` is short, human-readable, and safe to log. It is not a
  UI-facing string; the client picks copy off `error.code`.
- `error.details` is optional, ordered, and machine-readable (e.g. zod
  issue path + message). Keep it small.

### Codes

The current registry. New routes pick from this list before inventing a
new code.

| Code                   | HTTP | Meaning                                                |
|------------------------|------|--------------------------------------------------------|
| `INVALID_PARAMS`       | 400  | Body or query failed validation.                       |
| `UNAUTHORIZED`         | 401  | Missing or invalid credentials.                        |
| `NOT_FOUND`            | 404  | Resource does not exist.                               |
| `INVALID_ARTICLE`      | 404  | Slug not in the published set.                         |
| `RATE_LIMITED`         | 429  | Per-IP or per-token bucket exhausted. `Retry-After` set. |
| `QUOTA_EXCEEDED`       | 429  | Upstream quota hit. Surface as RATE_LIMITED to clients. |
| `INTERNAL`             | 500  | Unhandled failure. Operator logs the cause.            |
| `UPSTREAM_FAILED`      | 502  | A required dependency returned an error.               |
| `SERVICE_UNAVAILABLE`  | 503  | Dependency is reachable but reporting unhealthy.       |
| `NOT_CONFIGURED`       | 503  | An env var the route requires is unset.                |
| `TEMPORARILY_UNAVAILABLE` | 503 | Best-effort retry will likely succeed.                |

## Top-level JSON responses

These GET requests require no parameters. The handlers return HTTP 200
with a JSON object that omits the `ok` and `data` fields.

- [`/api/health`](../../app/api/health/route.ts) returns `status: "ok"`,
  `sha` (the build SHA or an empty string when unset) and `ts` (an ISO 8601
  timestamp).
- [`/api/radio-status`](../../app/api/radio-status/route.ts) returns
  `live: true` with the normalized `title` when a source supplies a nonempty
  string. Normalization can produce the fallback title. If neither source
  supplies a nonempty title, the handler returns the fallback title with
  `live: false`.
- [`/api/stats`](../../app/api/stats/route.ts) returns `stars` (a number)
  and `fetched_at` (an ISO 8601 timestamp). If the upstream request fails
  or returns no usable star count, the handler returns cached values when
  available. With no cached values, it returns `stars: 0`, the Unix epoch
  for `fetched_at` and `fallback: true`.

## Pagination envelope (list responses)

When a route returns a list, the success payload nests inside `data` and
follows this shape.

```ts
type Page<T> = {
  items: T[];
  total?: number;
  cursor?: string;
};
```

- `items` is always present and may be empty.
- `total` is optional. Only include it when it is cheap to compute. Do
  not expose a stale `total` from a partial scan.
- `cursor` is an opaque continuation token. Clients pass it back as a
  query parameter to fetch the next page. Absence means no more pages.

A successful list response therefore looks like:

```json
{
  "ok": true,
  "data": {
    "items": [{ "id": "abc", "title": "..." }],
    "cursor": "eyJvZmZzZXQiOjIwfQ"
  }
}
```

## Streaming routes

`/api/ask` returns Server-Sent Events. The wire format is unrelated to
the JSON envelope above. Error frames stay as:

```
event: error
data: { "type": "error", "code": "INVALID_PARAMS", "message": "query is required" }
```

The `type` field identifies the SSE error event. The `code` and `message`
fields match those in the JSON envelope's `error` block, so clients can
use the same error mapper for both formats.

## Worked examples

### Invalid request body

```json
{
  "ok": false,
  "error": {
    "code": "INVALID_PARAMS",
    "message": "invalid email"
  }
}
```

### Validation with field-level details

```json
{
  "ok": false,
  "error": {
    "code": "INVALID_PARAMS",
    "message": "invalid request",
    "details": [
      { "path": ["slug"], "message": "must be lowercase" }
    ]
  }
}
```

### GET /api/stats

```json
{
  "stars": 42,
  "fetched_at": "2026-05-20T09:00:00.000Z"
}
```

### List

```json
{
  "ok": true,
  "data": {
    "items": [
      { "url": "https://bernstein.run/blog/a", "score": 0.91 }
    ]
  }
}
```
