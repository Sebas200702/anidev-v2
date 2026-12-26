/**
 * Payload of `GET /api/search/preview`, as the quick-search panel and the
 * top result card read it.
 *
 * @module domains/search/utils/preview-facts/types
 * @remarks
 * Shared code cannot import a domain, so this mirrors
 * `search-preview-schema` (the route validates every response against it).
 */
import type { QuickSearchStream } from '@search/utils/search-rows'

type Text = string | null

/** A linked work with its poster or cover. */
export interface PreviewWork {
  malId: number
  title: string
  imageUrl: string
}

/** A playable song. */
export interface PreviewSong {
  id: number
  title: string
  typeCode: string
  animeTitle: Text
  coverUrl: string
  audioUrl: string
}

export interface AnimePreview {
  type: 'anime'
  imageUrl: string
  synopsis: Text
  genres: string[]
  titleJapanese: Text
  duration: Text
  airedFrom: Text
  airedTo: Text
  broadcastDay: Text
  source: Text
  rating: Text
  scoredBy: number | null
}

export interface MangaPreview {
  type: 'manga'
  imageUrl: string
  synopsis: Text
  genres: string[]
  authors: string[]
  publishedFrom: Text
  publishedTo: Text
  members: number | null
  popularityRank: number | null
  adaptation: PreviewWork | null
}

export interface MusicPreview {
  type: 'music'
  imageUrl: string
  typeCode: string
  anime: { malId: number; title: string } | null
  sequence: number | null
  episodes: Text
  streams: QuickSearchStream[]
  artist: { id: number; name: string } | null
  moreByArtist: PreviewSong[]
}

interface CharacterPreview {
  type: 'characters'
  imageUrl: string
  voiceCast: { staffId: number; name: string; language: string }[]
  appearances: PreviewWork[]
}

interface ArtistPreview {
  type: 'artists'
  imageUrl: Text
  opCount: number
  edCount: number
  topSongs: PreviewSong[]
}

interface StaffPreview {
  type: 'staff'
  imageUrl: string
  kanji: Text
  voiceRoles: number
  credits: number
  birthday: Text
  /** Dub languages, most voiced first. */
  languages: string[]
  knownFor: {
    characterId: number
    character: string
    imageUrl: string
    animeTitle: Text
  }[]
}

interface StudioPreview {
  type: 'studios'
  about: Text
  established: Text
  studioWorks: number
  notableWorks: PreviewWork[]
}

export interface MagazinePreview {
  type: 'magazines'
  works: number
  publishing: number
  finished: number
  hiatus: number
  firstYear: number | null
  topManga: PreviewWork[]
}

/** One preview, discriminated by its catalog `type`. */
export type QuickSearchPreview =
  | AnimePreview
  | MangaPreview
  | MusicPreview
  | CharacterPreview
  | ArtistPreview
  | StaffPreview
  | StudioPreview
  | MagazinePreview

/** The preview of one catalog. */
export type PreviewOf<Type extends QuickSearchPreview['type']> = Extract<
  QuickSearchPreview,
  { type: Type }
>
