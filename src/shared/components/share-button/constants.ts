/**
 * Constants for the shared {@link ShareButton}.
 *
 * @module shared/components/share-button/constants
 */
import type { ShareOutcome } from './types'

/** Accessible name of the icon-only button. */
export const SHARE_LABEL = 'Share'

/**
 * What the visually hidden live region announces per outcome.
 *
 * @remarks
 * `shared` and `cancelled` stay silent: the native sheet already spoke for
 * itself, and a dismissal is not news.
 */
export const SHARE_MESSAGES: Record<ShareOutcome, string> = {
  shared: '',
  cancelled: '',
  copied: 'Link copied',
  failed: 'Could not share this link',
}
