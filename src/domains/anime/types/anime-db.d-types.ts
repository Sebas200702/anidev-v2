/**
 * Database row types inferred from Drizzle schemas for the anime domain.
 *
 * @module domains/anime/types/anime-db
 * @remarks
 * All types use `InferSelectModel` — they represent **read** row shapes from Postgres. Join/relation
 * table row types live in {@link module:domains/anime/types/anime-relations-db} and are re-exported
 * here so existing `@anime/types/anime-db.d-types` imports keep working.
 */
import type { InferSelectModel } from 'drizzle-orm'
import type { anime, animeTitleSynonym } from '@db/schemas/anime'
import type { animeExternalIds } from '@db/schemas/anime-external'
import type { character, characterNickname } from '@db/schemas/character'
import type { episode } from '@db/schemas/episode'
import type { producer } from '@db/schemas/producer'
import type { staff } from '@db/schemas/staff'
import type { genre, theme, demographic } from '@db/schemas/anime-taxonomy'

// AnimeRelationsDB, AnimeCharacterDB, and other relation types are re-exported
// via the barrel at `@anime/types`. Import them from there or from
// `@anime/types/anime-relations.d-types` directly.

/**
 * Row shape for the `anime` table.
 *
 * @remarks
 * **Key fields:** `malId` (PK), `title`, `titleEnglish`, `titleJapanese`, `year`,
 * `status`, `score`, `synopsis`, `type`, `episodes`, `rating`, `season`.
 *
 * `isAdult` is omitted: it is a trigger-maintained filter flag the repositories
 * never project (see `safeAnimeFloor`).
 *
 * @see {@link animeRepository}
 */
export type AnimeDB = Omit<InferSelectModel<typeof anime>, 'isAdult'>

/**
 * Row shape for the `anime_title_synonym` table.
 *
 * @remarks
 * **Relationships:** `animeId` → `anime.mal_id`
 *
 * @see {@link animeTitleRepository}
 */
export type AnimeTitleSynonymDB = InferSelectModel<typeof animeTitleSynonym>

/**
 * Row shape for the `anime_external_ids` table.
 *
 * @remarks
 * **Key fields:** `animeId`, `kitsuId`, `tvdbId`, `animeThemesSlug`
 *
 * @see {@link animeExternalRepository}
 * @see {@link mapExternalIds}
 */
export type AnimeExternalDB = InferSelectModel<typeof animeExternalIds>

/**
 * Row shape for the `character` table.
 *
 * @see {@link characterRepository}
 */
export type CharacterDB = InferSelectModel<typeof character>

/**
 * Row shape for the `character_nickname` table.
 */
export type CharacterNicknameDB = InferSelectModel<typeof characterNickname>

/**
 * Row shape for the `producer` table.
 */
export type ProducerDB = InferSelectModel<typeof producer>

/**
 * Row shape for the `staff` table (people: creators and voice actors).
 *
 * @see {@link staffRepository}
 */
export type StaffDB = InferSelectModel<typeof staff>

/**
 * Row shape for the `episode` table (per-anime episode metadata).
 *
 * @see {@link animeEpisodesRepository}
 */
export type EpisodeDB = InferSelectModel<typeof episode>

/**
 * Row shape for the `genre` taxonomy table.
 *
 * @see {@link animeTaxonomyRepository.getGenresByAnimeId}
 */
export type GenreDB = InferSelectModel<typeof genre>

/**
 * Row shape for the `theme` taxonomy table.
 */
export type ThemeDB = InferSelectModel<typeof theme>

/**
 * Row shape for the `demographic` taxonomy table.
 */
export type DemographicDB = InferSelectModel<typeof demographic>
