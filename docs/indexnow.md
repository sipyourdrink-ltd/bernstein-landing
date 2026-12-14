# IndexNow after verified deployment

`scripts/submit-indexnow.mjs` remains the existing notifier. Running it without
`--post-deploy`, including the normal npm `postbuild`, is an offline no-op.
Never announce a build before it is live. The production deployment owner invokes
the explicit command only after activation, exact revision verification, health,
and public-page checks pass. A failed notification is recorded separately and
does not roll back an otherwise healthy deployment.

## Invocation and existing state

Use the existing deployment's proof files and previous
`data/last-sitemap-snapshot.json`; do not generate another key. Supply an absolute,
private, persistent state directory outside the checkout, Docker build context,
and public files. Keep it across release swaps and container restarts. The script
enforces an outside-checkout/public directory and uses permissions 0700/0600.
The deployer remains responsible for excluding that directory from image builds
and public mounts.

```sh
node scripts/submit-indexnow.mjs --post-deploy \
  --revision "$VERIFIED_REVISION" \
  --receipt "$PRIVATE_DEPLOYMENT_RECEIPT" \
  --state-dir "$PRIVATE_INDEXNOW_STATE" \
  --legacy-snapshot "$EXISTING_SITEMAP_SNAPSHOT" \
  --public-dir "$EXISTING_PUBLIC_FILES"
```

The receipt is private operational data, created by the deployment owner **after**
live verification. It must match the exact 40-character revision, canonical origin,
and a verification time within 24 hours. `changes` must come from verified content
differences, with URLs checked against the activated release; it must not come
from a build timestamp change or an unfiltered sitemap export.

```json
{
  "version": 1,
  "revision": "<verified 40-character lowercase commit SHA>",
  "origin": "https://bernstein.run",
  "verifiedAt": "<actual ISO UTC verification time>",
  "changes": [
    { "url": "https://bernstein.run/cli-quickstart", "kind": "updated" }
  ]
}
```

Kinds are `added`, `updated`, and `removed`. Added and updated URLs must be in the
live sitemap; removed URLs must have existed in the prior snapshot and be absent
from the live sitemap. The script additionally verifies each removal's public
404/410 or 301/308 redirect to a current same-origin sitemap URL. Private/API, credentialed, off-origin,
query-string, fragment, and ambiguous encoded URLs are rejected. A malformed,
empty, oversized, or unavailable sitemap is an error rather than a mass removal.

The existing v2 `(URL, lastmod)` snapshot is imported once. Legacy v1 URL-only
snapshots retain unknown lastmod values. Neither import causes a full-site POST.
With no historical snapshot, the first run establishes a `baseline_only` record
and sends **zero** notifications; future genuine changes use the resulting state.
Malformed existing state fails explicitly rather than becoming empty history.
An empty changes list records `no_changes` and retains an existing baseline.

## Delivery and interpretation

Only `https://api.indexnow.org/indexnow` is used; participating engines share
submissions. There is no parallel Bing POST and no automatic retry or fallback.
A batch is at most 1,000 URLs, with at most 10,000 attempted URLs per UTC day and
at least one hour between nonempty attempts. Failed attempts consume the budget.
Oversized changes or exhausted budget fail explicitly without truncating and
forgetting the rest. Every network request has a ten-second deadline. Public GET
responses are bounded and redirects are rejected. Provider response bodies are
never read or logged because they may echo ownership proof material.

| Receipt state | Meaning and next action |
| --- | --- |
| `received` | HTTP 200: notification received; indexing is not established. |
| `key_validation_pending` | HTTP 202: received, ownership validation pending; indexing is not established. |
| `rejected` | Other non-5xx HTTP status: baseline unchanged; investigate the exact status before any operator retry. |
| `uncertain` / `in_flight` | Timeout, transport error, 5xx, or interrupted attempt: receipt is ambiguous; baseline unchanged; review is required before further notifications. |
| `baseline_only` | No prior history: baseline stored, zero URLs submitted. |
| `no_changes` / `skipped_build` | No notification attempted. |
| `already_*` | Same revision and delta already recorded: zero further network requests. |

The provider payload takes URL and ownership-proof strings from public HTTP
responses. The private manifest only selects the authorized public delta. Private
files are opened with `O_NOFOLLOW`, then checked/read through the same descriptor,
with a fixed byte limit even if a file grows during the read.

The private `state.json` is written atomically and synced, with an exclusive
`submit.lock`. An `in_flight` receipt is durably stored **before** the POST so a
crash cannot silently resend the same batch. Only HTTP 200 or 202 advances an
existing baseline. Receipt IDs include origin, revision, and normalized changes;
repeating the same verified deployment cannot duplicate the notification.

Uncertain attempts intentionally stop subsequent deployment notifications. Keep
all state and deployment evidence; reconcile with provider/deployment evidence
before a deliberate operator action. Do not delete receipts, reset the baseline,
or rotate keys to force a replay. A leftover lock also requires checking that no
notifier remains active before removing just the lock. Repair failures without
reverting to the previous build-time notifier.

This command emits only fixed status/error codes and counts, never proof values,
proof-file URLs, response bodies, or private receipt contents. Nonzero exit means
the explicit notification needs attention; it is not a failed website deployment.

## Existing HTTP trigger

The legacy bearer-gated `/api/indexnow` route is not the deployment integration.
Do not add a caller or configure a new trigger/key for it: it lacks this durable
delta/receipt contract. The accepted deployment workflow uses only this script.
Audit any pre-existing callers separately before changing their ownership.

## Offline verification and rollback

`node --test --experimental-strip-types tests/indexnow-deploy.test.ts` is also
included by the existing `npm test` glob. It uses synthetic proofs and injected
HTTP responses; it never submits to a real search engine. It checks build no-op,
single endpoint, explicit deltas/removals, migration, accepted versus unavailable
states, repeat behavior, ambiguity, private boundaries, quotas, locks, and bounds.

Rollback the application using its existing release procedure. Keep the private
notifier state, and suspend only the post-deployment notification hook if needed.
Do not restore automatic build-time submissions or erase accepted history.

Protocol: <https://www.indexnow.org/documentation>. Verified 2026-12-14.
