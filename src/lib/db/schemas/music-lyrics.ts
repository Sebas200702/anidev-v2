/**
 * @module lib/db/schemas/music-lyrics
 *
 * Persisted lyrics per music track (`music_lyrics`) and the per-cut aligned
 * output (`music_lyric_cut`).
 *
 * @remarks `music_lyrics` holds the raw lyrics resolved from an external
 * provider, one row per track. `music_lyric_cut` holds the aligned lines for
 * one playable cut of that track (an AnimeThemes version or an AniSkip clip),
 * written by the alignment worker. `music.lyrics` is untouched.
 *
 * @see {@link module:lib/db/schemas/music} for the parent track
 */
import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core'
import { music } from '@db/schemas/music'

/** One aligned lyric line of a cut. */
export interface LyricCutLine {
  timeMs: number
  text: string
  romaji?: string
  es?: string
  en?: string
  /** Set by the global aligner; all optional so older rows stay valid. */
  endMs?: number
  sourceIndex?: number
  confidence?: number
  words?: { text: string; startMs: number; endMs: number }[]
  /** Provider translation by source line (language detected on read). */
  translation?: string
}

/**
 * Raw resolved lyrics of a track (`music_lyrics` table).
 *
 * **Key columns:**
 * - `musicId` — PK and FK to {@link music.id}; cascade on delete.
 * - `source` — Provider the lyrics came from.
 * - `synced` — Whether `lrc` carries timestamps.
 * - `lrc` / `plain` / `translationLrc` — Lyric bodies; each nullable.
 * - `matchScore` — Provider match confidence.
 */
export const musicLyrics = pgTable('music_lyrics', {
  musicId: integer('music_id')
    .primaryKey()
    .references(() => music.id, { onDelete: 'cascade' }),
  source: text('source').notNull(),
  synced: boolean('synced').notNull().default(false),
  lrc: text('lrc'),
  plain: text('plain'),
  translationLrc: text('translation_lrc'),
  matchScore: real('match_score'),
  fetchedAt: timestamp('fetched_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * Aligned lyrics of one cut of a track (`music_lyric_cut` table).
 *
 * **Key columns:**
 * - `cutKey` — `version:<versionId>` or `episode:<animeId>:<ep>:<startMs>`.
 * - `status` — `pending` | `aligned` | `plain` | `failed`.
 * - `lines` — Aligned lines, see {@link LyricCutLine}.
 * - `attempts` / `error` — Worker retry bookkeeping.
 */
export const musicLyricCut = pgTable(
  'music_lyric_cut',
  {
    id: serial('id').primaryKey(),
    musicId: integer('music_id')
      .notNull()
      .references(() => music.id, { onDelete: 'cascade' }),
    cutKey: text('cut_key').notNull(),
    status: text('status').notNull().default('pending'),
    lines: jsonb('lines').$type<LyricCutLine[]>(),
    confidence: real('confidence'),
    durationMs: integer('duration_ms'),
    attempts: integer('attempts').notNull().default(0),
    error: text('error'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique('music_lyric_cut_music_cut_unique').on(t.musicId, t.cutKey),
    index('music_lyric_cut_status_idx').on(t.status),
    check(
      'music_lyric_cut_status_check',
      sql`${t.status} in ('pending', 'aligned', 'plain', 'failed')`
    ),
  ]
)

/** Row type of `music_lyrics`. */
export type MusicLyricsRow = typeof musicLyrics.$inferSelect
/** Insert type of `music_lyrics`. */
export type NewMusicLyricsRow = typeof musicLyrics.$inferInsert
/** Row type of `music_lyric_cut`. */
export type MusicLyricCutRow = typeof musicLyricCut.$inferSelect
/** Insert type of `music_lyric_cut`. */
export type NewMusicLyricCutRow = typeof musicLyricCut.$inferInsert
