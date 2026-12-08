/**
 * Pure logic behind the {@link ShareButton}.
 *
 * @module shared/components/share-button/helpers
 * @remarks
 * Takes the `navigator` capabilities as an argument so every branch is
 * unit-tested without a browser.
 */
import type { ShareCapabilities, SharePayload, ShareOutcome } from './types'

const isAbortError = (error: unknown): boolean =>
  error instanceof Error && error.name === 'AbortError'

const copyLink = async (
  url: string,
  capabilities: ShareCapabilities
): Promise<ShareOutcome> => {
  if (!capabilities.clipboard) return 'failed'
  try {
    await capabilities.clipboard.writeText(url)
    return 'copied'
  } catch {
    return 'failed'
  }
}

/**
 * Shares through the native sheet, falling back to copying the URL.
 *
 * @returns `cancelled` when the viewer dismissed the sheet (an `AbortError`,
 * which is not a failure and must not trigger the copy fallback)
 *
 * @example
 * ```ts
 * const outcome = await shareLink({ title, url }, navigator)
 * ```
 */
export const shareLink = async (
  data: SharePayload,
  capabilities: ShareCapabilities
): Promise<ShareOutcome> => {
  if (!capabilities.share) return copyLink(data.url, capabilities)
  try {
    await capabilities.share(data)
    return 'shared'
  } catch (error) {
    if (isAbortError(error)) return 'cancelled'
    return copyLink(data.url, capabilities)
  }
}
