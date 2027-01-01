/**
 * The sections a TV page is made of, in the order it shows them.
 *
 * @module domains/tv/utils/tv-blocks/types
 * @remarks Every text comes already in the language of the page.
 */
import type { AnimeFeature } from '@anime/types'
import type { TvRailData } from '@tv/utils/card-data'

/** A way into the catalog: a genre, a decade, a studio. */
export interface TvTile {
  href: string
  label: string
  meta?: string
  imageUrl?: string | null
  /** The picture is a logo: drawn whole, and instead of the name. */
  isLogo?: boolean
}

export type TvBlock =
  | ({ kind: 'rail' } & TvRailData)
  | { kind: 'tiles'; title: string; tiles: TvTile[] }
  | {
      kind: 'chips'
      label: string
      chips: { label: string; href: string; isCurrent: boolean }[]
    }
  | {
      kind: 'feature'
      title: string
      feature: AnimeFeature
      /** Over its banner, instead of beside its character art. */
      isWide: boolean
    }
  | { kind: 'discord' }
