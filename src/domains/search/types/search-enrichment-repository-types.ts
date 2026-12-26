/**
 * Row types of the search enrichment repository.
 *
 * @module domains/search/repositories/search-enrichment/types
 */

/** Search-only anime fields, keyed by `malId`. */
export type AnimeEnrichmentRow = {
  malId: number
  titleEnglish: string | null
  titleJapanese: string | null
  season: string | null
  episodes: number | null
  rank: number | null
  studio: string | null
}

/** Search-only printed-media fields, keyed by `malId`. */
export type MangaEnrichmentRow = {
  malId: number
  titleEnglish: string | null
  titleJapanese: string | null
  volumes: number | null
  serialization: string | null
}

/** A dub credit of a character (top staff per language). */
export type VoiceActorRow = {
  name: string
  language: string
  staffId?: number
}

/** Search-only character aggregates, keyed by `malId`. */
export type CharacterEnrichmentRow = {
  malId: number
  /** Lowest `castRoleRankSql` over its non-adult anime (0 main … 2 other). */
  roleRank: number | null
  animeCount: number
  animeMalId: number | null
  animeTitle: string | null
  voiceActors: VoiceActorRow[]
}

/** Search-only staff aggregates, keyed by `malId`. */
export type StaffEnrichmentRow = {
  malId: number
  /** `date_of_birth` as `YYYY-MM-DD`, else the raw `birthday` text. */
  birthday: string | null
  voiceRoles: number
  credits: number
}

/** The top song of an artist, keyed by `artistId`. */
export type ArtistEnrichmentRow = {
  artistId: number
  songTitle: string
  animeTitle: string
}
