/**
 * Classes of the publication status bar.
 *
 * @module domains/producer/components/status-stack/constants
 * @remarks
 * Full class names (Tailwind only emits what it finds in source) on the same
 * theme tokens as the status chip: success while publishing, the accent when
 * finished, warning on hiatus, danger when discontinued.
 */
import type { MagazineStatusKey } from '@producer/mappers/producer-page'

/** Fill class of each publication state. */
export const STATUS_FILL: Record<MagazineStatusKey, string> = {
  finished: 'bg-editorial-accent',
  publishing: 'bg-success',
  'on-hiatus': 'bg-warning',
  discontinued: 'bg-danger',
}
