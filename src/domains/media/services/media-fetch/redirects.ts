/**
 * Redirect-safe upstream fetching.
 *
 * @module domains/media/services/media-fetch/redirects
 * @remarks
 * `fetch` is called with `redirect: 'manual'` and every hop — the first URL and
 * each `Location` — is validated (literal + DNS) **before** it is requested, so
 * an open redirect on an allowed host cannot pivot to an internal address.
 */
import { ErrorCodes } from '@shared/errors/codes'
import { InfraError } from '@shared/errors/app-error'
import { assertSafeExternalUrlResolved } from '@shared/utils/safe-external-url'

/** Maximum redirect hops followed before giving up. */
export const MAX_REDIRECTS = 3

/**
 * Fetches `mediaUrl`, following at most {@link MAX_REDIRECTS} validated hops.
 *
 * @param mediaUrl - Absolute starting URL
 * @param init - Request init; `redirect` is forced to `'manual'`
 * @param transport - Fetch implementation; defaults to the global `fetch`
 * @returns The first non-redirect response
 * @throws {DomainError} When any hop is unsafe
 * @throws {InfraError} When redirects exceed the cap or lack a `Location`
 */
export const fetchFollowingSafeRedirects = (
  mediaUrl: string,
  init: RequestInit,
  transport: typeof fetch = fetch
): Promise<Response> => fetchHop(mediaUrl, init, mediaUrl, 0, transport)

/** Resolves a `Location` header against the URL that answered with it. */
const resolveLocation = (response: Response, currentUrl: string): string => {
  const location = response.headers.get('location')
  if (!location) {
    throw new InfraError(
      ErrorCodes.EXTERNAL_API_ERROR,
      'Redirect without Location',
      { url: currentUrl, status: response.status }
    )
  }
  try {
    return new URL(location, currentUrl).toString()
  } catch {
    throw new InfraError(
      ErrorCodes.EXTERNAL_API_ERROR,
      'Invalid redirect Location',
      { url: currentUrl, location }
    )
  }
}

/**
 * Validates and requests one hop, recursing into the next `Location`.
 *
 * @remarks
 * Hops are sequential by nature — each URL comes from the previous response —
 * so this recurses instead of awaiting inside a loop.
 */
const fetchHop = async (
  currentUrl: string,
  init: RequestInit,
  mediaUrl: string,
  hop: number,
  transport: typeof fetch
): Promise<Response> => {
  if (hop > MAX_REDIRECTS) {
    throw new InfraError(ErrorCodes.EXTERNAL_API_ERROR, 'Too many redirects', {
      url: mediaUrl,
    })
  }
  await assertSafeExternalUrlResolved(currentUrl)
  const response = await transport(currentUrl, { ...init, redirect: 'manual' })

  const isRedirect = response.status >= 300 && response.status < 400
  if (!isRedirect) return response

  await response.body?.cancel().catch(() => {})
  const nextUrl = resolveLocation(response, currentUrl)
  return fetchHop(nextUrl, init, mediaUrl, hop + 1, transport)
}
