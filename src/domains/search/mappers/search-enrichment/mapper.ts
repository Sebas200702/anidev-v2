/**
 * Pure mappers that merge enrichment rows into search cards.
 *
 * @module domains/search/mappers/search-enrichment/mapper
 * @remarks
 * A card without a row (unknown id, or a failed enrichment query) still gets
 * every field, as `null` / `0` / `[]`, so the response shape never varies.
 */
import type { AnimeCard } from '@anime/types'
import type { MangaCard } from '@manga/types'
import type { ArtistCard } from '@music/types'
import type { CharacterCard, PersonCard } from '@people/types'
import type {
  AnimeEnrichmentRow,
  ArtistEnrichmentRow,
  CharacterEnrichmentRow,
  MangaEnrichmentRow,
  StaffEnrichmentRow,
} from '@search/repositories/search-enrichment'
import type {
  AnimeSearchCard,
  ArtistSearchCard,
  CharacterSearchCard,
  MangaSearchCard,
  StaffSearchCard,
} from '@search/services/catalog-search/types'
import {
  pickVoiceActors,
  toCastRoleLabel,
  toIsoBirthday,
  toStaffKind,
} from './helpers'

/** Adds English title, season, episodes, rank and studio to an anime card. */
export const mergeAnimeCard = (
  card: AnimeCard,
  row: AnimeEnrichmentRow | undefined
): AnimeSearchCard => ({
  ...card,
  titleEnglish: row?.titleEnglish ?? card.titleEnglish ?? null,
  titleJapanese: row?.titleJapanese ?? card.titleJapanese ?? null,
  season: row?.season ?? null,
  episodes: row?.episodes ?? null,
  rank: row?.rank ?? null,
  studio: row?.studio ?? null,
})

/** Adds English title, volumes and magazine to a printed-media card. */
export const mergeMangaCard = (
  card: MangaCard,
  row: MangaEnrichmentRow | undefined
): MangaSearchCard => ({
  ...card,
  titleEnglish: row?.titleEnglish ?? card.titleEnglish ?? null,
  titleJapanese: row?.titleJapanese ?? card.titleJapanese ?? null,
  volumes: row?.volumes ?? null,
  serialization: row?.serialization ?? null,
})

/** Adds role, best-known anime, appearance count and voice actors. */
export const mergeCharacterCard = (
  card: CharacterCard,
  row: CharacterEnrichmentRow | undefined
): CharacterSearchCard => ({
  ...card,
  role: toCastRoleLabel(row?.roleRank ?? null),
  anime:
    row?.animeMalId != null && row.animeTitle != null
      ? { malId: row.animeMalId, title: row.animeTitle }
      : null,
  animeCount: row?.animeCount ?? 0,
  voiceActors: pickVoiceActors(row?.voiceActors ?? []),
})

/** Adds credit counts, ISO birthday and kind to a staff card. */
export const mergeStaffCard = (
  card: PersonCard,
  row: StaffEnrichmentRow | undefined
): StaffSearchCard => {
  const voiceRoles = row?.voiceRoles ?? 0
  const credits = row?.credits ?? 0
  return {
    ...card,
    voiceRoles,
    credits,
    birthday: toIsoBirthday(row?.birthday ?? null),
    kind: toStaffKind(voiceRoles, credits),
  }
}

/** Adds the song of the artist's most popular anime. */
export const mergeArtistCard = (
  card: ArtistCard,
  row: ArtistEnrichmentRow | undefined
): ArtistSearchCard => ({
  ...card,
  topSong: row ? { title: row.songTitle, animeTitle: row.animeTitle } : null,
})
