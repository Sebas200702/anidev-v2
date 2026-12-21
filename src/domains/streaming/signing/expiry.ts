/**
 * Quantized expiry for signed `/api/stream` URLs.
 *
 * @module domains/streaming/signing/expiry
 */
import { STREAM_EXPIRY_WINDOW_SECONDS } from '@streaming/constants'

/**
 * Computes the signed expiry (unix seconds) for a URL minted now.
 *
 * @remarks The expiry is the end of the first fixed window that is at least
 * `ttlSeconds` away, so every mint inside one window yields identical URLs
 * (the edge can then share cached segments between viewers) and a URL is
 * never valid for less than `ttlSeconds`. Validation is unchanged.
 *
 * @param ttlSeconds - Minimum lifetime of the URL
 * @param nowMs - Current epoch ms; injectable for tests
 */
export const quantizedExpiry = (
  ttlSeconds: number,
  nowMs = Date.now()
): number =>
  Math.ceil(
    (Math.floor(nowMs / 1000) + ttlSeconds) / STREAM_EXPIRY_WINDOW_SECONDS
  ) * STREAM_EXPIRY_WINDOW_SECONDS
