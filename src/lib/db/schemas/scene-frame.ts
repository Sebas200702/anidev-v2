/**
 * @module lib/db/schemas/scene-frame
 *
 * Own scene index (S21): one row per kept video frame of an episode, with its
 * 64-bit pHash and dHash and eight generated 16-bit band columns for the
 * banded (multi-index hashing) Hamming lookup.
 *
 * @remarks
 * `phash`/`dhash` are unsigned 64-bit values stored as signed `bigint`
 * (`toSignedInt64`). `b0`-`b3` are the 16-bit slices of `phash` (low to high),
 * `b4`-`b7` those of `dhash`, each `slice - 32768` as `smallint` — the exact
 * band math of `scripts/scene-index/pg-bench-banded-sql.ts`. Two rows within
 * combined Hamming distance 7 share at least one band (pigeonhole). Each band
 * has its own btree.
 *
 * @see {@link module:lib/db/schemas/anime} for the parent row
 */
import { sql } from 'drizzle-orm'
import {
  bigint,
  bigserial,
  check,
  index,
  integer,
  pgTable,
  smallint,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { anime } from '@db/schemas/anime'

/** SQL of band `i` (0-3 pHash, 4-7 dHash): 16-bit slice minus 32768. */
const band = (i: number) =>
  sql.raw(
    `((((${i < 4 ? 'phash' : 'dhash'} >> ${(i % 4) * 16}) & 65535) - 32768)::smallint)`
  )

const bandColumn = (name: string, i: number) =>
  smallint(name).generatedAlwaysAs(band(i))

/**
 * Frame row (`scene_frame` table).
 *
 * - `animeId` — FK to {@link anime.malId}; cascade on delete.
 * - `ptsMs` — frame time in the episode, milliseconds.
 * - `source` — provider/variant the frame was decoded from (optional).
 * - `segment` — `op` / `ed` for a frame of an opening / ending theme (S22);
 *   `null` for every other frame.
 */
export const sceneFrame = pgTable(
  'scene_frame',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    animeId: integer('anime_id')
      .notNull()
      .references(() => anime.malId, { onDelete: 'cascade' }),
    episode: integer('episode').notNull(),
    ptsMs: integer('pts_ms').notNull(),
    phash: bigint('phash', { mode: 'bigint' }).notNull(),
    dhash: bigint('dhash', { mode: 'bigint' }).notNull(),
    source: text('source'),
    segment: text('segment'),
    b0: bandColumn('b0', 0),
    b1: bandColumn('b1', 1),
    b2: bandColumn('b2', 2),
    b3: bandColumn('b3', 3),
    b4: bandColumn('b4', 4),
    b5: bandColumn('b5', 5),
    b6: bandColumn('b6', 6),
    b7: bandColumn('b7', 7),
  },
  (t) => [
    uniqueIndex('scene_frame_anime_episode_pts_uq').on(
      t.animeId,
      t.episode,
      t.ptsMs
    ),
    check('scene_frame_segment_chk', sql`${t.segment} in ('op', 'ed')`),
    index('scene_frame_b0_idx').on(t.b0),
    index('scene_frame_b1_idx').on(t.b1),
    index('scene_frame_b2_idx').on(t.b2),
    index('scene_frame_b3_idx').on(t.b3),
    index('scene_frame_b4_idx').on(t.b4),
    index('scene_frame_b5_idx').on(t.b5),
    index('scene_frame_b6_idx').on(t.b6),
    index('scene_frame_b7_idx').on(t.b7),
  ]
)
