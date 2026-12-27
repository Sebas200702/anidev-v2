/**
 * Raw rows of the quick-search preview queries.
 *
 * @module domains/search/repositories/search-preview/types
 * @remarks
 * Linked works and songs carry ids only; the service adds their media URLs.
 */
import type { MediaAsset } from '@media/types/media-types'
import type { PersonNames } from '@music/utils/same-person'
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

type AnimePreviewRow = {
  synopsis: string | null
  genres: string[]
  titleJapanese: string | null
  duration: string | null
  airedFrom: string | null
  airedTo: string | null
  broadcastDay: string | null
  source: string | null
  rating: string | null
  scoredBy: number | null
}

type MangaPreviewRow = {
  synopsis: string | null
  genres: string[]
  authors: string[]
  publishedFrom: string | null
  publishedTo: string | null
  members: number | null
  popularityRank: number | null
  adaptation: PreviewWorkRow | null
}

type MusicPreviewRow = {
  typeCode: string
  anime: PreviewWorkRow | null
  sequence: number | null
  episodes: string | null
  streams: { provider: string; url: string }[]
  artist: { id: number; name: string } | null
  moreByArtist: PreviewSongRow[]
}

type CharacterPreviewRow = {
  voiceCast: { staffId: number; name: string; language: string }[]
  appearances: PreviewWorkRow[]
}

type ArtistPreviewRow = {
  /** The artist that answers: the kept one for a merged id. */
  artistId?: number
  media?: MediaAsset[]
  malId: number | null
  artistName: string
  /** Names of the staff row `malId` points to. */
  staff: PersonNames | null
  opCount: number
  edCount: number
  topSongs: PreviewSongRow[]
}

type StaffPreviewRow = {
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

type StudioPreviewRow = {
  about: string | null
  established: string | null
  studioWorks: number
  notableWorks: PreviewWorkRow[]
}

type MagazinePreviewRow = {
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
