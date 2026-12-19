/**
 * Signed storyboard URLs.
 *
 * @module domains/streaming/signing/storyboard
 */
import { STREAM_URL_TTL_SECONDS } from '@streaming/constants'
import { seal } from '@streaming/crypto'
import { quantizedExpiry } from './expiry'
import { signStreamSource } from './signer'

/**
 * Mints a signed storyboard path anchored to a cached source.
 *
 * @remarks Same contract as the subtitle path
 * (`/api/stream/{sourceId}/{expiry}/{hmac}/sb/{sealedBlob}`): the signature
 * authorizes the cached source and the blob seals the provider VTT URL, which
 * is guarded by the host policy at serve time. Minted per request, never stored.
 *
 * @param sourceId - Source ref authorizing the proxy lookup
 * @param storyboardUrl - Provider storyboard VTT URL from the cached source
 * @param ttlSeconds - Lifetime of the minted URL; defaults to one playback
 * @returns Origin-relative signed storyboard path
 * @throws {DomainError} `STREAM_NOT_CONFIGURED` when the secret is unset
 */
export const mintStoryboardUrl = (
  sourceId: string,
  storyboardUrl: string,
  ttlSeconds = STREAM_URL_TTL_SECONDS
): string => {
  const expiry = String(quantizedExpiry(ttlSeconds))
  const hmac = signStreamSource(sourceId, expiry)
  return `/api/stream/${sourceId}/${expiry}/${hmac}/sb/${seal(storyboardUrl)}`
}
