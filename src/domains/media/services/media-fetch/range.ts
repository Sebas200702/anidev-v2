/**
 * Byte-range helpers of the raw media proxy.
 *
 * @module domains/media/services/media-fetch/range
 * @remarks
 * A `<video>`/`<audio>` element asks for `bytes=0-` and then follows the
 * `206` chunks it gets, so the proxy answers each request with at most
 * {@link MEDIA_RANGE_BUDGET_BYTES}. Files bigger than the proxy's raw cap
 * stay playable without ever raising that cap.
 */

/** Most bytes one ranged response carries (8 MiB). */
export const MEDIA_RANGE_BUDGET_BYTES = 8 * 1024 * 1024

const SINGLE_RANGE = /^bytes=(\d*)-(\d*)$/

/**
 * Narrows a client `Range` so it never asks for more than the budget.
 *
 * @param range - A syntactically valid `Range` header value
 * @param budget - Largest slice to request, in bytes
 * @returns The range to send upstream; multi-range values are untouched
 * @example
 * clampRange('bytes=0-') // 'bytes=0-8388607'
 * clampRange('bytes=-90000000') // 'bytes=-8388608'
 */
export const clampRange = (
  range: string,
  budget: number = MEDIA_RANGE_BUDGET_BYTES
): string => {
  const match = SINGLE_RANGE.exec(range)
  if (!match) return range
  const [, start, end] = match
  if (start === '') return Number(end) > budget ? `bytes=-${budget}` : range
  const first = Number(start)
  const last = end === '' ? Infinity : Number(end)
  return last - first + 1 > budget
    ? `bytes=${first}-${first + budget - 1}`
    : range
}

/**
 * Whether a request begins a stream (no range, or one from byte 0), which is
 * what the strict `/media` budget charges once; follow-up chunks are free.
 */
export const isStreamStart = (range: string | null | undefined): boolean => {
  if (!range) return true
  const match = SINGLE_RANGE.exec(range)
  return !match || match[1] === '0'
}
