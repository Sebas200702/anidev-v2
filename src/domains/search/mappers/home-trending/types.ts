/**
 * Types of the home trending dossier.
 *
 * @module domains/search/mappers/home-trending/types
 */

/** Catalogs the dossier ranks, in switcher order. */
export type TrendingKind =
  | 'anime'
  | 'manga'
  | 'character'
  | 'music'
  | 'artist'
  | 'studio'
  | 'magazine'
  | 'staff'

/** Raw value of a spec field, before empty ones are dropped. */
export type TrendingFieldValue = string | number | null | undefined

/**
 * Field of the dossier's spec list. `key` doubles as the label and picks
 * the icon (`Type`, `Episodes`, `Studio`, …).
 */
export interface TrendingField {
  key: string
  value: string
  /** Rendered in the score colour. */
  isScore?: boolean
}

/**
 * The #1 entry of one catalog, by catalog statistics (not search logs).
 *
 * @remarks
 * Image fields are proxied `/media` URLs; any may be absent and the
 * component falls back to an icon.
 */
export interface TrendingEntry {
  kind: TrendingKind
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  /** Second line: English title, native name or best-known works. */
  altTitle?: string
  /** Japanese name drawn in the character illustration. */
  nativeName?: string
  /** Detail page, or a filtered search when the catalog has none. */
  href: string
  /** Poster, cover, portrait or song art. */
  imageUrl?: string
  /** Clear logo (anime) or company logo (studio). */
  logoUrl?: string
  /** Wide art for the blurred backdrop (anime banner). */
  backdropUrl?: string
  /** Covers of up to three best-known works (people and companies). */
  workUrls: string[]
  synopsis?: string
  /** Headline statistic, e.g. `{ label: 'Members', value: '3.9M' }`. */
  metric: { label: string; value: string }
  fields: TrendingField[]
}
