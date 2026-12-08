/**
 * Types for the shared {@link ShareButton}.
 *
 * @module shared/components/share-button/types
 */

/** Props accepted by {@link ShareButton}. */
export interface ShareButtonProps {
  /** Absolute URL to share or copy. */
  url: string
  /** Title handed to the native share sheet. */
  title: string
  /** Optional blurb handed to the native share sheet. */
  text?: string
}

/** Payload for `navigator.share`. */
export interface SharePayload {
  title: string
  text?: string
  url: string
}

/** The subset of `navigator` the share flow needs. */
export interface ShareCapabilities {
  share?: (data: SharePayload) => Promise<void>
  clipboard?: { writeText: (text: string) => Promise<void> }
}

/** How a share attempt ended. */
export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed'
