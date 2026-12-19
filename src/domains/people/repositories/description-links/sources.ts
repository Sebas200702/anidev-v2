/**
 * Where each external catalog id lives, per entity kind.
 *
 * @module domains/people/repositories/description-links/sources
 * @remarks
 * Table-driven, the storage side of `LINK_SITES`: one entry per
 * `(kind, provider)` names the column holding that site's id and how to reach
 * the AniDev entity. A provider without an entry for a kind is never resolved.
 */
import { character } from '@db/schemas/character'
import { characterExternal } from '@db/schemas/character-external'
import { manga } from '@db/schemas/manga'
import { mangaExternalIds } from '@db/schemas/manga-external'
import { staff } from '@db/schemas/staff'
import { PROVISIONAL_NAME_PATTERN } from '@people/repositories/shared'
import { safeCharacterSql } from '@people/repositories/shared'
import type { LinkKind, LinkProvider } from '@utils/rich-text'
import { sql } from 'drizzle-orm'
import { ANIME_SOURCES } from './sources-anime'
import { external, own, type LinkSource } from './source-builders'

export type { LinkSource } from './source-builders'

const characterVisible = sql`${character.name} NOT LIKE ${PROVISIONAL_NAME_PATTERN} AND ${safeCharacterSql()}`

const mangaVisible = sql`NOT ${manga.isAdult}`

const M = mangaExternalIds
const C = characterExternal

/** `(kind, provider)` to its source. */
export const LINK_SOURCES: Readonly<
  Record<LinkKind, Partial<Record<LinkProvider, LinkSource>>>
> = {
  anime: ANIME_SOURCES,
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
