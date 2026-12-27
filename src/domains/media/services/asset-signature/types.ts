/**
 * Types of the asset signature unit.
 *
 * @module domains/media/services/asset-signature/types
 */

/** Hash of the stored pictures of a slot, and the tag of each one. */
export type AssetSignature = {
  hash: string
  tags: string[]
  /** Entity revision known before the rows were read; `0` without one. */
  revision: number
}

export type Entry = AssetSignature & { at: number }

export interface SignatureOptions {
  /** Picture tag the request names, if any. */
  tag?: string
  /** Read the rows again even when a fresh entry exists. */
  isForced?: boolean
  /** Runs before a read the caller has to pay for. */
  onRead?: () => Promise<unknown>
}
