/**
 * Types of the sign-in of a TV from a phone.
 *
 * @module domains/auth/services/device-link/types
 */

/** What a TV needs to show a code and wait for it. */
export interface DeviceLink {
  /** Secret of the TV; never shown. */
  deviceCode: string
  /** Code people type, in two groups. */
  userCode: string
  /** QR of the approval page: side in modules and the path of the dark ones. */
  qr: { size: number; path: string }
  expiresInSeconds: number
  intervalSeconds: number
}

/** Where a code stands for the TV that shows it. */
export type DeviceLinkStatus = 'pending' | 'approved' | 'denied' | 'expired'

/** A code as its reviewer sees it; `undefined` when it cannot be used. */
export type DeviceReview = { userCode: string; device: string } | undefined
