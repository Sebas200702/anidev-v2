/**
 * Raw rows of the home trending dossier queries.
 *
 * @module domains/search/repositories/home-trending/types
 * @remarks
 * Linked works carry ids only; the service adds their media URLs.
 */

/** A linked anime or manga, best known first. */
import type { MediaAsset } from '@media/types/media-types'
import type { PersonNames } from '@music/utils/same-person'

type TrendingWorkRow = { malId: number; title: string }

export type TrendingAnimeRow = {
  malId: number
  title: string
  titleEnglish: string | null
  titleJapanese: string | null
  type: string | null
  episodes: number | null
  season: string | null
  year: number | null
  studio: string | null
  source: string | null
  score: number | null
  status: string | null
  members: number | null
  synopsis: string | null
}

export type TrendingMangaRow = {
  malId: number
  title: string
  titleEnglish: string | null
  titleJapanese: string | null
  type: string | null
  authors: string[]
  serialization: string | null
  year: number | null
  chapters: number | null
  volumes: number | null
  score: number | null
  status: string | null
  members: number | null
  synopsis: string | null
}

export type TrendingCharacterRow = {
  malId: number
  name: string
  nameKanji: string | null
  about: string | null
  favorites: number | null
  series: { title: string; role: string }[]
  voices: { name: string; language: string }[]
  appearances: number
}

export type TrendingMusicRow = {
  id: number
  title: string | null
  sequence: number | null
  episodes: string | null
  releaseYear: number | null
  animeId: number
  anime: string
  animeYear: number | null
  members: number | null
  artists: string[]
}

export type TrendingArtistRow = {
  id: number
  name: string
  staffId: number | null
  hasPortrait: boolean
  /** Its own posters, preferred first. */
  media?: MediaAsset[]
  /** Names of the staff row `staffId` points to. */
  staff: PersonNames | null
  songs: number
  animes: number
  topSongs: { title: string | null; animeId: number; anime: string }[]
}

export type TrendingStudioRow = {
  malId: number
  title: string
  established: string | null
  hasLogo: boolean
  inTop: number
  titles: number
  works: TrendingWorkRow[]
}

export type TrendingMagazineRow = {
  title: string
  magazineId: number | null
  hasLogo?: boolean
  inTop: number
  series: number
  works: TrendingWorkRow[]
}

export type TrendingStaffRow = {
  malId: number
  name: string
  roles: string
  credits: number
  works: TrendingWorkRow[]
}
