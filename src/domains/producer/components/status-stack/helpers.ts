/**
 * Text summary of the publication status bar.
 *
 * @module domains/producer/components/status-stack/helpers
 */
import type { StatusSegment } from '@producer/mappers/producer-page'

/**
 * `1,061 finished, 63 publishing` for the accessible name of the bar.
 *
 * @param segments - Series per state; empty ones are skipped
 * @returns The comma-separated summary, empty without series
 */
export const getStatusSummary = (segments: StatusSegment[]): string =>
  segments
    .filter(({ count }) => count > 0)
    .map(
      ({ count, label }) =>
        `${count.toLocaleString('en-US')} ${label.toLowerCase()}`
    )
    .join(', ')
