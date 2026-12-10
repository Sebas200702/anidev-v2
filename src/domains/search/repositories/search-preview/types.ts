/**
 * Raw rows of the quick-search preview queries.
 *
 * @module domains/search/repositories/search-preview/types
 * @remarks
 * Linked works and songs carry ids only; the service adds their media URLs.
 */
import type { CATALOG_SEARCH_API_TYPES } from '@search/constants'

/** A catalog a preview can describe. */
export type SearchPreviewType = (typeof CATALOG_SEARCH_API_TYPES)[number]

/** A linked anime or manga. */
export type PreviewWorkRow = { malId: number; title: string }

/** A song of an artist, named after its most popular anime. */
export type PreviewSongRow = {
  id: number
  title: string
  typeCode: string
  animeTitle: string | null
}

export type AnimePreviewRow = {
  synopsis: string | null
  genres: string[]
  titleJapanese: string | null
  duration: string | null
  airedFrom: string | null
  airedTo: string | null
  source: string | null
  rating: string | null
  scoredBy: number | null
}

export type MangaPreviewRow = {
  synopsis: string | null
  genres: string[]
  authors: string[]
  publishedFrom: string | null
  publishedTo: string | null
  members: number | null
  popularityRank: number | null
  adaptation: PreviewWorkRow | null
}

export type MusicPreviewRow = {
  typeCode: string
  anime: PreviewWorkRow | null
  sequence: number | null
  episodes: string | null
  streams: { provider: string; url: string }[]
  artist: { id: number; name: string } | null
  moreByArtist: PreviewSongRow[]
}

export type CharacterPreviewRow = {
  voiceCast: { staffId: number; name: string; language: string }[]
  appearances: PreviewWorkRow[]
}

export type ArtistPreviewRow = {
  malId: number | null
  opCount: number
  edCount: number
  topSongs: PreviewSongRow[]
}

export type StaffPreviewRow = {
  kanji: string | null
  birthday: string | null
  voiceRoles: number
  credits: number
  /** Dub languages, most voiced first. */
  languages: string[]
  knownFor: {
    characterId: number
    character: string
    animeTitle: string | null
  }[]
}

export type StudioPreviewRow = {
  about: string | null
  established: string | null
  studioWorks: number
  notableWorks: PreviewWorkRow[]
}

export type MagazinePreviewRow = {
  works: number
  publishing: number
  finished: number
  hiatus: number
  firstYear: number | null
  topManga: PreviewWorkRow[]
}

/** Raw row of each catalog's preview query. */
export type PreviewRowByType = {
  anime: AnimePreviewRow
  manga: MangaPreviewRow
  music: MusicPreviewRow
  characters: CharacterPreviewRow
  artists: ArtistPreviewRow
  staff: StaffPreviewRow
  studios: StudioPreviewRow
  magazines: MagazinePreviewRow
}
