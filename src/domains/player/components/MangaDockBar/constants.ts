/**
 * Shared classes and labels of the docked manga bar.
 *
 * @module domains/player/components/MangaDockBar/constants
 */
import { TICKET_CLASS } from '@player/components/TicketMenu'
import type { ReadingDirection, ReadingMode } from '@player/engines/manga'
import type { FitMode } from '@player/utils/manga-zoom'

/** Ticket: shared 36px mono text button (open state brand-300 + brand-950). */
export const TICKET = `${TICKET_CLASS} group max-sm:px-2.5`

/** Ticket lit by a non-default value (zoom other than 100%). */
export const TICKET_ON = 'border-brand-300 bg-brand-950 text-editorial-ink'

/** Quiet icon button. */
export { QUIET_CLASS as QUIET } from '@player/components/TicketMenu'

/** Reading mode labels. */
export const MODE_LABELS: Record<ReadingMode, string> = {
  single: 'Single page',
  double: 'Double page',
  vertical: 'Continuous vertical',
  horizontal: 'Continuous horizontal',
}

/** Reading direction labels. */
export const DIRECTION_LABELS: Record<ReadingDirection, string> = {
  rtl: 'Right to left',
  ltr: 'Left to right',
  vertical: 'Vertical',
}

/** Fit labels. */
export const FIT_LABELS: Record<FitMode, string> = {
  width: 'Fit width',
  height: 'Fit height',
  original: 'Original size',
}

/** Short fit names shown on the ticket. */
export const FIT_TICKETS: Record<FitMode, string> = {
  width: 'Width',
  height: 'Height',
  original: '1:1',
}

/** Language names shown in the menu; unknown codes show the code. */
export const LANGUAGE_NAMES: Record<string, string> = {
  es: 'Spanish',
  en: 'English',
  pt: 'Portuguese',
  fr: 'French',
  it: 'Italian',
  de: 'German',
  ja: '日本語',
}
