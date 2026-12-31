/**
 * @module lib/db/schemas/anime
 *
 * Core anime catalog tables: primary anime metadata keyed by MyAnimeList ID
 * and alternate title synonyms for search and display localization.
 *
 * @remarks
 * `malId` is the stable primary key across the schema graph. Synonym titles
 * cascade-delete when parent anime rows are removed. Nullable fields mirror
 * MAL optional metadata (e.g. `titleEnglish`, `synopsis`).
 *
 * @see {@link module:lib/db/schemas/anime-relations} for genre/staff/character links
 * @see {@link module:lib/db/schemas/anime-media} for poster and image assets
 * @see {@link module:lib/db/schemas/anime-external} for third-party IDs
 */
import {
  boolean,
  integer,
  real,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { animeIndexes } from './anime-indexes'
import { searchFoldIndex } from './search-fold-index'

/**
 * Primary anime catalog record (`anime` table) keyed by MyAnimeList ID.
 *
 * **Key columns:**
 * - `malId` — Primary key; MAL numeric anime id.
 * - `title` — Canonical display title (required).
 * - `type` / `status` — MAL type string (TV, Movie, etc.) and airing status.
 * - `score` / `scoredBy` — Community score aggregate and voter count.
 * - `year` / `season` — Broadcast period for filters and sorting.
 * - `synopsis` / `background` — Long-form descriptive text.
 *
 * @see {@link animeTitleSynonym} for alternate searchable titles
 */
export const anime = pgTable(
  'anime',
  {
    malId: integer('mal_id').primaryKey().notNull(),
    title: text('title').notNull(),
    titleEnglish: text('title_english'),
    titleJapanese: text('title_japanese'),
    type: text('type'),
    status: text('status'),
    episodes: integer('episodes'),
    score: real('score'),
    scoredBy: integer('scored_by'),
    popularityRank: integer('popularity_rank'),
    rating: text('rating'),
    year: integer('year'),
    season: text('season'),
    synopsis: text('synopsis'),
    background: text('background'),
    // Cobertura del catálogo (change `catalog-coverage-fields`): todo nullable,
    // lo puebla el pipeline (Modo A promoción o Modo B incremental), nunca
    // request-time. `rank`/`members`/`favorites` son stats de MAL (Jikan);
    // `trailer*`/`source`/aired los puede adelantar AniList.
    broadcastDay: text('broadcast_day'),
    broadcastTime: text('broadcast_time'),
    broadcastTimezone: text('broadcast_timezone'),
    airedFrom: timestamp('aired_from', { withTimezone: true }),
    airedTo: timestamp('aired_to', { withTimezone: true }),
    trailerYoutubeId: text('trailer_youtube_id'),
    trailerEmbedUrl: text('trailer_embed_url'),
    duration: text('duration'),
    source: text('source'),
    rank: integer('rank'),
    members: integer('members'),
    favorites: integer('favorites'),
    /**
     * Adult-content flag kept by database triggers (`anime_adult_value`):
     * adult rating, an adult genre, or an unrated entry with an adult-when-
     * unrated genre. Never written by the application.
     */
    isAdult: boolean('is_adult').notNull().default(false),
  },
  animeIndexes
)

/**
 * Alternate or localized titles (`anime_title_synonym` table) for an anime entry.
 *
 * **Key columns:**
 * - `animeId` — FK to {@link anime.malId}; cascade on delete.
 * - `title` — Synonym string; unique per `(animeId, title)` pair.
 *
 * @see {@link anime} parent record
 */
export const animeTitleSynonym = pgTable(
  'anime_title_synonym',
  {
    id: serial('id').primaryKey(),
    animeId: integer('anime_id')
      .notNull()
      .references(() => anime.malId, { onDelete: 'cascade' }),
    title: text('title').notNull(),
  },
  (t) => [
    uniqueIndex('anime_title_synonym_anime_id_title_idx').on(
      t.animeId,
      t.title
    ),
    searchFoldIndex('anime_title_synonym_title_fold_trgm_idx', t.title),
  ]
)
