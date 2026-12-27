/**
 * Download of a visitor's image URL: HTTPS on port 443 only, a socket pinned
 * to a validated public address, and no more bytes than an upload may have.
 *
 * @module domains/search/services/image-search/download-image
 * @remarks
 * The port rule and the pinned transport apply to every redirect hop.
 */

import { fetchFollowingSafeRedirects } from '@media/services/media-fetch'
import { MAX_IMAGE_BYTES } from '@search/utils/image-request'
import { DomainError, InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { pinnedFetch } from '@streaming/services/upstream-fetch'

/** As the media proxy does: some hosts refuse a spoofed browser. */
const NAMED_HOSTS = /(^|\.)(wikimedia|wikipedia|wikidata|mangadex)\.org$/

const headersFor = (url: string): Record<string, string> => {
  const accept = { Accept: 'image/jpeg,image/png,image/webp' }
  if (NAMED_HOSTS.test(new URL(url).hostname)) {
    return { ...accept, 'User-Agent': 'AniDevMediaProxy/1.0 (image optimizer)' }
  }
  return {
    ...accept,
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    Referer: 'https://myanimelist.net/',
  }
}

const failed = (reason: string, context: Record<string, unknown> = {}) =>
  new InfraError(ErrorCodes.EXTERNAL_API_ERROR, reason, context)

/** Never holds more than the upload limit; leaving the loop cancels. */
const readCapped = async (response: Response): Promise<Uint8Array> => {
  if (Number(response.headers.get('content-length')) > MAX_IMAGE_BYTES) {
    await response.body?.cancel().catch(() => {})
    throw failed('Image exceeds byte budget')
  }
  const chunks: Uint8Array[] = []
  let size = 0
  for await (const chunk of response.body ?? []) {
    size += chunk.byteLength
    if (size > MAX_IMAGE_BYTES) throw failed('Image exceeds byte budget')
    chunks.push(chunk)
  }
  return new Uint8Array(Buffer.concat(chunks))
}

/** `URL.port` is empty for 443, the default of HTTPS. */
const onDefaultPort: typeof fetch = async (input, init) => {
  if (new URL(String(input)).port !== '') {
    throw new DomainError(ErrorCodes.INVALID_IMAGE_PATH, 'Unsafe external URL')
  }
  return pinnedFetch(input, init)
}

export async function downloadImage(
  url: string,
  signal: AbortSignal
): Promise<Uint8Array> {
  const response = await fetchFollowingSafeRedirects(
    url,
    { signal, headers: headersFor(url) },
    onDefaultPort
  )
  if (response.ok) return readCapped(response)
  await response.body?.cancel().catch(() => {})
  throw failed('Failed to fetch media', { status: response.status })
}
