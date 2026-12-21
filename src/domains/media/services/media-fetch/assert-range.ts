/**
 * Syntactic validation of client `Range` headers before they are forwarded.
 *
 * @module domains/media/services/media-fetch/assert-range
 */
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

const RANGE_SPEC = String.raw`(?:\d+-\d*|-\d+)`

/** Single or multi byte-range header (`bytes=0-99`, `bytes=-500`, `bytes=10-`). */
const RANGE_HEADER_PATTERN = new RegExp(
  String.raw`^bytes=${RANGE_SPEC}(?:,\s*${RANGE_SPEC})*$`
)

/**
 * Checks that a `Range` header is syntactically valid before forwarding it.
 *
 * @param range - Raw client `Range` header value
 * @throws {DomainError} `VALIDATION_ERROR` (HTTP 400) for malformed or inverted ranges
 * @internal
 */
export const assertValidRangeHeader = (range: string): void => {
  const isInverted = range
    .slice('bytes='.length)
    .split(',')
    .some((spec) => {
      const [start, end] = spec.trim().split('-')
      return Boolean(start) && Boolean(end) && Number(start) > Number(end)
    })

  if (!RANGE_HEADER_PATTERN.test(range) || isInverted) {
    throw new DomainError(ErrorCodes.VALIDATION_ERROR, 'Invalid Range header', {
      range,
    })
  }
}
