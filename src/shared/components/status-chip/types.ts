/**
 * Types of the status chip.
 *
 * @module shared/components/status-chip/types
 */

export interface StatusChipProps {
  /**
   * Raw anime or manga status (`Currently Airing`, `RELEASING`, `on_hiatus`…).
   * Unknown or empty values render nothing.
   */
  status: string | null | undefined
}
