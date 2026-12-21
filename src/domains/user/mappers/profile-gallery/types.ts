/**
 * @module domains/user/mappers/profile-gallery/types
 */
import type { MediaAsset } from '@media/types'

/** A character whose portrait can be used as picture. */
export interface GalleryCharacter {
  id: number
  name: string
  role: string
  imageUrl: string
}

/** A background that can be used as banner. */
export interface GalleryBanner {
  animeId: number
  /** 1-based position among the anime's backgrounds, sent when picking it. */
  variant: number
  imageUrl: string
}

/** Pictures and banners of one anime. */
export interface GalleryGroup {
  animeId: number
  title: string
  characters: GalleryCharacter[]
  banners: GalleryBanner[]
}

export interface GalleryAnimeRow {
  malId: number
  title: string
  titleEnglish: string | null
}

/** One character of an anime, most popular first within the result. */
export interface GalleryCastRow {
  animeId: number
  characterId: number
  name: string
  role: string
}

export interface MapProfileGalleryInput {
  animes: GalleryAnimeRow[]
  cast: GalleryCastRow[]
  mediaByAnime: Record<number, MediaAsset[]>
}
