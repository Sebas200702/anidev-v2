# Source failure ranking from sub-request failures

When a signed sub-request (segment, key) of `/api/stream` fails
upstream, the source is recorded as failed (`markSourceFailed`), so
`rankWithAlternatives` offers it after healthy sources for the failure TTL.

## What counts

- Upstream `5xx`, dead-link statuses `403`/`404`/`410`, timeouts and transport
  errors without a status.
- Never: other `4xx` (including a client's bad Range / `416`), content
  validation failures (`details.reason`), client aborts (`request.signal` or an
  `AbortError` cause), our own signature/source-not-found errors, and master
  (manifest) requests, which already refresh the source link, and subtitle
  (`vtt`) sub-requests: subtitle hosts are separate from the video CDN and a
  dead track link says nothing about whether the source plays.

## Throttle and safety

Source health is global. Recording is throttled per source to one write per
30 s through an atomic Dragonfly `SET rl:stream-fail-record:<sourceId> NX EX 30`
(`cache/source-health/throttle.ts`), shared by every instance. Dragonfly errors
fail open: no extra write, and the original stream error is rethrown untouched.
Recovery needs no success write; marks expire after `SOURCE_FAILURE_TTL_SECONDS`.
