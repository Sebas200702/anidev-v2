/**
 * Types of the premiere-date rule.
 *
 * @module shared/utils/premiere-date/types
 */

/** How much of a premiere date is confirmed. */
export type PremierePrecision = 'day' | 'month' | 'year'

export interface PremiereInput {
  /** `YYYY-MM-DD` or a full ISO timestamp. */
  airedFrom: string | null
  status: string | null | undefined
  broadcastDay: string | null | undefined
}
