/**
 * Where each external catalog id lives, per entity kind.
 *
 * @module domains/people/repositories/description-links/sources
 * @remarks
 * Table-driven, the storage side of `LINK_SITES`: one entry per
 * `(kind, provider)` names the column holding that site's id and how to reach
 * the AniDev entity. A provider without an entry for a kind is never resolved.
 */
import { anime } from '@db/schemas/anime'
import { animeExternalIds } from '@db/schemas/anime-external'
import { character } from '@db/schemas/character'
import { characterExternal } from '@db/schemas/character-external'
import { manga } from '@db/schemas/manga'
import { mangaExternalIds } from '@db/schemas/manga-external'
import { staff } from '@db/schemas/staff'
import { PROVISIONAL_NAME_PATTERN } from '@people/repositories/shared/sql'
import { safeCharacterSql } from '@people/repositories/shared/safe-character'
import type { LinkKind, LinkProvider } from '@utils/rich-text'
import { sql, type SQL } from 'drizzle-orm'
import type { AnyPgColumn, AnyPgTable } from 'drizzle-orm/pg-core'

/** One id column and how its row reaches the entity. */
export interface LinkSource {
  /** Column holding the external id (cast to text in the result). */
  ref: AnyPgColumn
  /** Table that owns `ref`. */
  from: AnyPgTable
  /** Join of `from` to the entity table; absent when `ref` is on it. */
  join?: SQL
  /** Entity table. */
  entity: AnyPgTable
  /** Column with the entity's AniDev id. */
  id: AnyPgColumn
  /** Column with the name or title the slug comes from. */
  name: AnyPgColumn
  /** Extra visibility filter. */
  where?: SQL
}

const external = (
  from: AnyPgTable,
  ref: AnyPgColumn,
  fk: AnyPgColumn,
  entity: AnyPgTable,
  id: AnyPgColumn,
  name: AnyPgColumn,
  where?: SQL
): LinkSource => ({
  ref,
  from,
  join: sql`${id} = ${fk}`,
  entity,
  id,
  name,
  where,
})

const own = (
  entity: AnyPgTable,
  id: AnyPgColumn,
  name: AnyPgColumn,
  where?: SQL
): LinkSource => ({
  ref: id,
  from: entity,
  entity,
  id,
  name,
  where,
})

const characterVisible = sql`${character.name} NOT LIKE ${PROVISIONAL_NAME_PATTERN} AND ${safeCharacterSql()}`

const animeVisible = sql`NOT ${anime.isAdult}`
const mangaVisible = sql`NOT ${manga.isAdult}`

const A = animeExternalIds
const M = mangaExternalIds
const C = characterExternal

/** `(kind, provider)` to its source. */
export const LINK_SOURCES: Readonly<
  Record<LinkKind, Partial<Record<LinkProvider, LinkSource>>>
> = {
  anime: {
    mal: own(anime, anime.malId, anime.title, animeVisible),
    anilist: external(
      A,
      A.anilistId,
      A.animeId,
      anime,
      anime.malId,
      anime.title,
      animeVisible
    ),
    kitsu: external(
      A,
      A.kitsuId,
      A.animeId,
      anime,
      anime.malId,
      anime.title,
      animeVisible
    ),
    ann: external(
      A,
      A.annId,
      A.animeId,
      anime,
      anime.malId,
      anime.title,
      animeVisible
    ),
    tmdb: external(
      A,
      A.tmdbId,
      A.animeId,
      anime,
      anime.malId,
      anime.title,
      animeVisible
    ),
    tvdb: external(
      A,
      A.tvdbId,
      A.animeId,
      anime,
      anime.malId,
      anime.title,
      animeVisible
    ),
    animethemes: external(
      A,
      A.animeThemesSlug,
      A.animeId,
      anime,
      anime.malId,
      anime.title,
      animeVisible
    ),
  },
  manga: {
    mal: own(manga, manga.malId, manga.title, mangaVisible),
    anilist: external(
      M,
      M.anilistId,
      M.mangaId,
      manga,
      manga.malId,
      manga.title,
      mangaVisible
    ),
    kitsu: external(
      M,
      M.kitsuId,
      M.mangaId,
      manga,
      manga.malId,
      manga.title,
      mangaVisible
    ),
  },
  character: {
    // `character.mal_id` is the MAL id only for MAL-sourced rows: go through
    // the external table, which is null for the others.
    mal: external(
      C,
      C.malId,
      C.characterId,
      character,
      character.malId,
      character.name,
      characterVisible
    ),
    anilist: external(
      C,
      C.anilistId,
      C.characterId,
      character,
      character.malId,
      character.name,
      characterVisible
    ),
    anidb: external(
      C,
      C.anidbId,
      C.characterId,
      character,
      character.malId,
      character.name,
      characterVisible
    ),
  },
  staff: {
    mal: own(staff, staff.malId, staff.name),
    anilist: { ...own(staff, staff.anilistId, staff.name), id: staff.malId },
  },
}
