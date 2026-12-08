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
 * @returns The first non-redirect response
 * @throws {DomainError} When any hop is unsafe
 * @throws {InfraError} When redirects exceed the cap or lack a `Location`
 */
export const fetchFollowingSafeRedirects = async (
  mediaUrl: string,
  init: RequestInit
): Promise<Response> => {
  let currentUrl = mediaUrl

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertSafeExternalUrlResolved(currentUrl)
    const response = await fetch(currentUrl, { ...init, redirect: 'manual' })

    const isRedirect = response.status >= 300 && response.status < 400
    if (!isRedirect) return response

    const location = response.headers.get('location')
    await response.body?.cancel().catch(() => {})
    if (!location) {
      throw new InfraError(
        ErrorCodes.EXTERNAL_API_ERROR,
        'Redirect without Location',
        { url: currentUrl, status: response.status }
      )
    }
    try {
      currentUrl = new URL(location, currentUrl).toString()
    } catch {
      throw new InfraError(
        ErrorCodes.EXTERNAL_API_ERROR,
        'Invalid redirect Location',
        { url: currentUrl, location }
      )
    }
  }

  throw new InfraError(ErrorCodes.EXTERNAL_API_ERROR, 'Too many redirects', {
    url: mediaUrl,
  })
}
