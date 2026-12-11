/**
 * @module lib/db/schemas/episode
 *
 * Episode-level metadata for anime series: core episode rows, streaming source
 * URLs, and per-language subtitle tracks. Scoped to a parent anime via FK.
 *
 * @remarks
 * Episode numbers are unique per anime (`episode_anime_number_unique`). Sources
 * and subtitles cascade-delete when an episode row is removed. Duration and
 * aired fields are stored as text to preserve upstream formatting. Sources are
 * unique per `(episode, provider, audio)` so scraper refreshes upsert in
 * place; `src` stores the mutable (possibly sealed) stream payload.
 *
 * @see {@link module:lib/db/schemas/anime} for parent series
 * @see {@link module:lib/db/schemas/episode-media} for episode thumbnails
 */
import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { anime } from '@db/schemas/anime'

/**
 * Episode record (`episode` table) scoped to a parent anime series.
 *
 * **Key columns:**
 * - `id` — Surrogate primary key (auto-increment).
 * - `animeId` — FK to {@link anime.malId}; cascade on delete.
 * - `number` — Episode index within series; unique per anime.
 * - `title` — Episode title (required).
 * - `synopsis` / `duration` / `aired` — Optional descriptive metadata.
 */
export const episode = pgTable(
  'episode',
  {
    id: serial('id').primaryKey(),
    animeId: integer('anime_id')
      .notNull()
      .references(() => anime.malId, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    synopsis: text('synopsis'),
    duration: text('duration'),
    aired: text('aired'),
    number: integer('number').notNull(),
  },
  (t) => [uniqueIndex('episode_anime_number_unique').on(t.animeId, t.number)]
)

/**
 * Streaming source for an episode (`episode_source` table): one row per
 * `(episode, provider, audio)` combination, unique via
 * `episode_source_episode_provider_audio_unique`.
 *
 * **Key columns:**
 * - `episodeId` — FK to {@link episode.id}; cascade on delete.
 * - `provider` — Upstream provider key (`sun`, `bee`, `hop`, `kiwi`, `knob`,
 *   `bun`, `cog`, `miruro`). Part of the unique key: the scraper upserts on
 *   it, so a token refresh rewrites the row instead of appending a duplicate.
 * - `src` — Opaque stream payload. For `miruro` rows this is the SEALED token
 *   the playback proxy unseals; it is mutable and refreshed by the scraper.
 *   The stable signed reference is {@link episodeSource.id}, never `src`.
 * - `serverName` — Optional upstream server label.
 * - `format` — Container format: `hls`, `mp4` or `webm`.
 * - `quality` — Optional resolution/quality label.
 * - `audio` — Audio track variant: `sub` (original audio + subtitles) or
 *   `dub`.
 * - `headers` — Flat key→value JSON merged on top of the playback proxy's
 *   per-host defaults. Server-side only, never exposed to the client.
 * - `priority` — Preference order within an episode/audio group (lower
 *   first); mirrors {@link module:lib/db/schemas/episode-media} `priority`.
 * - `audioLanguage` — Nullable canonical BCP-47 spoken language (`ja`, `en`,
 *   `es-419`); written by the scraper. `null` on legacy rows: the API falls
 *   back to a guess from `audio`.
 * - `hardsubLanguage` — Nullable canonical BCP-47 language of burned-in
 *   subtitles; `null` when the source has no hardsub.
 *
 * @remarks
 * Constrained value sets (`format`, `audio`) are plain `text` columns like the
 * rest of the schemas — the repo documents the allowed values here instead of
 * declaring `pgEnum`/`CHECK` constraints.
 */
export const episodeSource = pgTable(
  'episode_source',
  {
    id: serial('id').primaryKey(),
    episodeId: integer('episode_id')
      .notNull()
      .references(() => episode.id, { onDelete: 'cascade' }),
    src: text('src').notNull(),
    provider: text('provider').notNull(),
    serverName: text('server_name'),
    format: text('format').notNull(),
    quality: text('quality'),
    audio: text('audio').notNull(),
    headers: jsonb('headers'),
    priority: integer('priority').notNull().default(100),
    audioLanguage: text('audio_language'),
    hardsubLanguage: text('hardsub_language'),
  },
  (t) => [
    uniqueIndex('episode_source_episode_provider_audio_unique').on(
      t.episodeId,
      t.provider,
      t.audio
    ),
  ]
)

/**
 * Subtitle file (`episode_subtitle` table) for an episode and language.
 *
 * **Key columns:**
 * - `episodeId` — FK to {@link episode.id}.
 * - `language` — Subtitle language code or label.
 * - `src` — Subtitle file URL; unique with episode and language.
 */
export const episodeSubtitle = pgTable(
  'episode_subtitle',
  {
    id: serial('id').primaryKey(),
    episodeId: integer('episode_id')
      .notNull()
      .references(() => episode.id, { onDelete: 'cascade' }),
    language: text('language').notNull(),
    src: text('src').notNull(),
  },
  (t) => [
    uniqueIndex('episode_subtitle_unique').on(t.episodeId, t.language, t.src),
  ]
)
