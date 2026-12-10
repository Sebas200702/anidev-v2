/**
 * Lookup tables of the catalog status vocabulary.
 *
 * @module shared/utils/status/constants
 */
import type { CatalogStatus, StatusMark, StatusTone } from './types'

/**
 * Raw upstream spellings, already folded by `normalizeStatus` (lower case,
 * `_`/`-` as spaces), mapped to the shared vocabulary.
 *
 * @remarks
 * Anime rows come from MAL (`Currently Airing`); manga rows mix MAL
 * (`currently_publishing`) and AniList (`RELEASING`, `CANCELLED`).
 */
export const STATUS_ALIASES: Readonly<Record<string, CatalogStatus>> = {
  airing: 'airing',
  'currently airing': 'airing',
  finished: 'finished',
  'finished airing': 'finished',
  'not yet aired': 'not-yet-aired',
  'not yet released': 'not-yet-aired',
  publishing: 'publishing',
  'currently publishing': 'publishing',
  releasing: 'publishing',
  hiatus: 'on-hiatus',
  'on hiatus': 'on-hiatus',
  discontinued: 'discontinued',
  cancelled: 'discontinued',
  canceled: 'discontinued',
}

/** Human label per status, in sentence case (CSS uppercases it). */
export const STATUS_LABELS: Readonly<Record<CatalogStatus, string>> = {
  airing: 'Airing',
  finished: 'Finished',
  'not-yet-aired': 'Not yet aired',
  publishing: 'Publishing',
  'on-hiatus': 'On hiatus',
  discontinued: 'Discontinued',
}

/** Colour and shape per status. */
export const STATUS_APPEARANCE: Readonly<
  Record<CatalogStatus, { tone: StatusTone; mark: StatusMark }>
> = {
  airing: { tone: 'success', mark: 'dot' },
  finished: { tone: 'accent', mark: 'dot' },
  'not-yet-aired': { tone: 'warning', mark: 'dot' },
  publishing: { tone: 'success', mark: 'dot' },
  'on-hiatus': { tone: 'warning', mark: 'ring' },
  discontinued: { tone: 'danger', mark: 'cross' },
}

/** Glyph drawn for the `cross` mark. */
export const STATUS_CROSS_GLYPH = '✕'

/**
 * Every Tailwind class a status chip uses, spelled out in full.
 *
 * @remarks
 * Tailwind only emits classes it finds in source text, so a client-side
 * renderer must import these strings instead of building `bg-${tone}`.
 * `halo` is a static ring around the airing dot (no motion).
 */
export const STATUS_CHIP_CLASSES = {
  root: 'border-border-strong bg-surface rounded-editorial text-on-surface-muted font-label inline-flex items-center gap-1.5 border px-1.5 py-1 text-[10px] leading-none tracking-[0.14em] whitespace-nowrap uppercase',
  label: 'leading-none',
  mark: {
    dot: 'size-1.5 shrink-0 rounded-full',
    ring: 'size-1.5 shrink-0 rounded-full border',
    cross: 'shrink-0 text-[9px] leading-none font-bold',
  },
  tone: {
    success: {
      dot: 'bg-success',
      ring: 'border-success',
      cross: 'text-success',
    },
    accent: {
      dot: 'bg-editorial-accent',
      ring: 'border-editorial-accent',
      cross: 'text-editorial-accent',
    },
    warning: {
      dot: 'bg-warning',
      ring: 'border-warning',
      cross: 'text-warning',
    },
    danger: { dot: 'bg-danger', ring: 'border-danger', cross: 'text-danger' },
  },
  halo: 'ring-success/30 ring-2',
} as const satisfies {
  mark: Record<StatusMark, string>
  tone: Record<StatusTone, Record<StatusMark, string>>
  [key: string]: unknown
}
