/**
 * Constants for the shared {@link ShareButton}.
 *
 * @module shared/components/share-button/constants
 */
import type { ToastInput } from '@components/toaster'
import type { ShareOutcome } from './types'

type ShareToast = Pick<ToastInput, 'kind' | 'title'>

/** Accessible name of the icon-only button. */
export const SHARE_LABEL = 'Share'

/**
 * The toast of each outcome.
 *
 * @remarks
 * `shared` and `cancelled` stay silent: the native sheet already spoke for
 * itself, and a dismissal is not news.
 */
export const SHARE_TOASTS: Partial<Record<ShareOutcome, ShareToast>> = {
  copied: { kind: 'success', title: 'Link copied' },
  failed: { kind: 'error', title: 'Could not share this link' },
}
