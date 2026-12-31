/**
 * Status of the manga page enhancement: pending pages and why it fell back.
 *
 * @module domains/player/services/enhance/still-status
 * @remarks
 * The reader always shows a page; this state only tells the viewer whether
 * the enhanced copy is on screen, still rendering, or why the original is.
 */

import { clientText } from '@shared/i18n/translate/client'

/** Why the original page is shown instead of an enhanced copy. */
export type StillFallbackReason = 'unsupported' | 'too-large' | 'failed'

/** Something that happened to one page. */
export type StillEvent =
  | { type: 'pending' }
  | { type: 'ready' }
  /** The page needed no enhancement (every filter off). */
  | { type: 'idle' }
  | { type: 'fallback'; reason: StillFallbackReason }

/** What the ticket reads. */
export interface StillStatus {
  /** Pages being rendered right now. */
  pending: number
  /** Plain-words explanation of the latest fallback, or `null`. */
  notice: string | null
  /** The latest page is the enhanced copy. */
  isActive: boolean
}

/** Notice per fallback reason. */
const STILL_NOTICES: Record<StillFallbackReason, string> = {
  unsupported: 'WebGPU and WebGL2 unavailable: using original',
  'too-large': 'Page too large to enhance: using original',
  failed: 'Enhancement failed: using original',
}

/** Initial status. */
export const createIdleStillStatus = (): StillStatus => ({
  pending: 0,
  notice: null,
  isActive: false,
})

/** Applies one event to the status. */
export const reduceStillStatus = (
  status: StillStatus,
  event: StillEvent
): StillStatus => {
  if (event.type === 'pending')
    return { ...status, pending: status.pending + 1, notice: null }
  const pending = Math.max(0, status.pending - 1)
  if (event.type === 'ready') return { ...status, pending, isActive: true }
  if (event.type === 'idle') return { ...status, pending, isActive: false }
  return {
    pending,
    isActive: false,
    notice: clientText(STILL_NOTICES[event.reason]),
  }
}
