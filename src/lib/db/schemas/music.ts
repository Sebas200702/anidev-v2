/**
 * @module lib/db/schemas/music
 *
 * Music catalog schema: base tracks, versioned variants, and streamable
 * resolution assets (audio/video URLs). Supports multi-version OP/ED imports
 * with per-resolution media links.
 *
 * @remarks
 * `musicVersion.versionId` is referenced by {@link musicResolution} (not the
 * surrogate `musicVersion.id`). Unique indexes prevent duplicate version and
 * resolution rows during bulk import.
 *
 * @see {@link module:lib/db/schemas/music-media} for cover art
 * @see {@link module:lib/db/schemas/music-relations} for artist credits
 * @see {@link module:lib/db/schemas/anime-relations.animeMusic} for anime links
 */
import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  serial,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { compactSearchFoldIndex } from './search-fold-index'

/**
 * Base music track record (`music` table).
 *
 * **Key columns:**
 * - `id` — Primary key; stable music catalog id from import source.
 * - `title` — Track title (nullable for incomplete imports).
 * - `type` — Track category, `OP` or `ED` (CHECK-enforced); required.
 */
export const music = pgTable(
  'music',
  {
    id: integer('id').primaryKey().notNull(),
    title: text('title'),
    type: text('type').notNull(),
    /** Álbum al que pertenece la pista (Spotify/iTunes). */
    album: text('album'),
    /** Duración en segundos (Spotify/iTunes). */
    duration: integer('duration'),
    /** Fecha de publicación del álbum. */
    releaseDate: date('release_date'),
    /** Letra de la canción cuando la fuente la publica. */
    lyrics: text('lyrics'),
    /** Fuente que aportó la fila (mal, ann, animethemes, spotify, itunes). */
    source: text('source'),
    /**
     * Parental floor, kept by database triggers (`music_safe_value`): false
     * only when every linked anime is adult. Never written by the app.
     */
    isSafe: boolean('is_safe').notNull().default(true),
    /**
     * Members of the most popular linked anime (`music_popularity_value`),
     * null without a link or members. Never written by the application.
     */
    popularity: integer('popularity'),
  },
  (t) => [
    check('music_type_check', sql`${t.type} IN ('OP', 'ED')`),
    // Popularity order of the `safe` music list: the top page is a short walk
    // of this index instead of a sort over a per-row subquery.
    index('music_safe_popularity_idx')
      .on(t.popularity.desc().nullsLast(), t.id)
      .where(sql`${t.isSafe}`),
    // Backs the music title search, which matches the folded title without
    // spaces (`musicTitleMatchSql`, `compactFoldedContainsSql`): the
    // expression must stay equal.
    compactSearchFoldIndex('music_title_fold_trgm_idx', t.title),
  ]
)

/**
 * Versioned variant (`music_version` table) of a music track.
 *
 * **Key columns:**
 * - `musicId` — FK to {@link music.id}; cascade on delete.
 * - `version` / `versionId` — Version index and external version identifier.
 * - `versionId` unique — the external catalog id is the version's identity and
 *   is referenced by {@link musicResolution}; Postgres requires it be unique.
 */
export const musicVersion = pgTable(
  'music_version',
  {
    id: serial('id').primaryKey(),
    musicId: integer('music_id')
      .notNull()
      .references(() => music.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    versionId: integer('version_id').notNull().unique(),
  },
  (t) => [index('music_version_music_id_idx').on(t.musicId)]
)

/**
 * Streamable resolution assets (`music_resolution` table) for a music version.
 *
 * **Key columns:**
 * - `musicVersionId` — FK to {@link musicVersion.versionId} (not surrogate id).
 * - `songId` — External song identifier from media provider.
 * - `resolution` — Quality label (720p, 1080p, audio-only, etc.).
 * - `audioUrl` / `videoUrl` — Optional stream URLs for playback.
 */
export const musicResolution = pgTable(
  'music_resolution',
  {
    id: serial('id').primaryKey(),
    musicVersionId: integer('music_version_id')
      .notNull()
      .references(() => musicVersion.versionId, { onDelete: 'cascade' }),
    songId: integer('song_id').notNull(),
    resolution: text('resolution').notNull(),
    audioUrl: text('audio_url'),
    videoUrl: text('video_url'),
  },
  (t) => [
    uniqueIndex('music_resolution_song_res_unique').on(t.songId, t.resolution),
    index('music_resolution_version_id_idx').on(t.musicVersionId),
  ]
)
