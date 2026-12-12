/**
 * Shared classes and labels of the docked manga bar.
 *
 * @module domains/player/components/MangaDockBar/constants
 */
import type { ReadingDirection, ReadingMode } from '@player/engines/manga'
import type { FitMode } from '@player/utils/manga-zoom'

/** Ticket: outlined mono text button with an icon. */
export const TICKET =
  'font-label focus-visible:outline-focus inline-flex h-9 cursor-pointer items-center gap-2 rounded-editorial border-2 border-neutral-500 px-3 text-[11px] tracking-[0.16em] text-neutral-50 uppercase transition-colors hover:border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-neutral-500 aria-expanded:border-neutral-50 max-sm:px-2.5'

/** Quiet icon button. */
export const QUIET =
  'focus-visible:outline-focus grid size-9 cursor-pointer place-items-center rounded-editorial text-neutral-300 transition-colors hover:bg-white/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:text-editorial-ink'

/** Reading mode labels, Spanish as in the mockups. */
export const MODE_LABELS: Record<ReadingMode, string> = {
  single: 'Página única',
  double: 'Doble página',
  vertical: 'Vertical continuo',
  horizontal: 'Horizontal continuo',
}

/** Reading direction labels. */
export const DIRECTION_LABELS: Record<ReadingDirection, string> = {
  rtl: 'Derecha a izquierda',
  ltr: 'Izquierda a derecha',
  vertical: 'Vertical',
}

/** Fit labels. */
export const FIT_LABELS: Record<FitMode, string> = {
  width: 'Ajustar ancho',
  height: 'Ajustar alto',
  original: 'Tamaño original',
}

/** Short fit names shown on the ticket. */
export const FIT_TICKETS: Record<FitMode, string> = {
  width: 'Ancho',
  height: 'Alto',
  original: '1:1',
}

/** Language names shown in the menu; unknown codes show the code. */
export const LANGUAGE_NAMES: Record<string, string> = {
  es: 'Español',
  en: 'English',
  pt: 'Português',
  fr: 'Français',
  it: 'Italiano',
  de: 'Deutsch',
  ja: '日本語',
}
