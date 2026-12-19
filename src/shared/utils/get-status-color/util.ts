/**
 * Maps an anime or manga status to semantic color tokens and classes.
 *
 * @module shared/utils/get-status-color/util
 * @remarks
 * Raw values go through {@link normalizeStatus} first, so MAL (`Currently
 * Airing`) and AniList (`RELEASING`) spellings share one mapping.
 */
import { type CatalogStatus, normalizeStatus } from '@utils/status'

const STATUS_TOKENS: Record<CatalogStatus, string> = {
  airing: 'success',
  finished: 'editorial-accent',
  'not-yet-aired': 'warning',
  publishing: 'success',
  'on-hiatus': 'warning',
  discontinued: 'danger',
}

const FALLBACK_TOKEN = 'on-surface-muted'

/**
 * Full utility classes per token.
 *
 * @remarks
 * Tailwind only emits classes it finds in the source text, so an interpolated
 * `bg-${token}` never reaches the stylesheet. Consumers pick a class from this
 * table instead of building one.
 */
const STATUS_DOT_CLASSES: Record<string, string> = {
  success: 'bg-success',
  'editorial-accent': 'bg-editorial-accent',
  warning: 'bg-warning',
  danger: 'bg-danger',
  'on-surface-muted': 'bg-on-surface-muted',
}

/**
 * Resolves the token name that represents a status.
 *
 * @param status - Raw anime or manga status (case/underscore-insensitive)
 * @returns A semantic token name (`success`, `editorial-accent`, `warning`,
 *   `danger`), or `on-surface-muted` when unknown
 *
 * @example
 * ```typescript
 * getStatusColor('Currently Airing') // 'success'
 * getStatusColor('Whatever') // 'on-surface-muted'
 * ```
 */
export const getStatusColor = (status: string): string => {
  const normalized = normalizeStatus(status)
  return normalized ? STATUS_TOKENS[normalized] : FALLBACK_TOKEN
}

/**
 * Resolves the background class for a status dot.
 *
 * @param status - Raw anime or manga status
 * @returns A Tailwind class (e.g. `bg-success`)
 *
 * @example
 * ```astro
 * <span class:list={['size-1.5 rounded-full', getStatusDotClass(anime.status)]} />
 * ```
 */
export const getStatusDotClass = (status: string): string =>
  STATUS_DOT_CLASSES[getStatusColor(status)] ??
  STATUS_DOT_CLASSES[FALLBACK_TOKEN]
