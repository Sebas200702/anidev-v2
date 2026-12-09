/**
 * Integration tests for the `episode_source` playback schema against a real
 * Postgres (S-B, miruro playback feature).
 *
 * @module lib/db/__tests__/episode-source-playback.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Self-seeding in a reserved id range (`999_007_xxx`);
 * fixtures are removed in `afterAll` (the anime delete cascades through
 * `episode` into `episode_source`). Proves the **migrated** schema, not a
 * mock: the playback columns exist with the committed types/nullability/defaults,
 * the unique key is `(episode_id, provider, audio)` instead of the legacy
 * `(episode_id, src)`, and an upsert on that key refreshes `src` in place
 * without duplicating rows.
 *
 * Run locally against the docker stack after `bun run db:migrate`:
 * `RUN_DB_TESTS=1 bun run vitest run episode-source-playback`
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

const ANIME = 999_007_101

describe.skipIf(!enabled)(
  'episode_source playback schema (integration)',
  () => {
    let pool: PgPool
    let episodeId: number
    let subRowId: number

    beforeAll(async () => {
      await import('dotenv/config')
      const { Pool } = await import('pg')
      pool = new Pool({ connectionString: process.env.DATABASE_URL })

      await pool.query(
        `INSERT INTO anime (mal_id, title, type) VALUES ($1,'E2E Episode Source Anime','TV') ON CONFLICT (mal_id) DO NOTHING`,
        [ANIME]
      )
      const episode = await pool.query<{ id: number }>(
        'INSERT INTO episode (anime_id, title, number) VALUES ($1,$2,$3) RETURNING id',
        [ANIME, 'Episode Source Integration Episode', 1]
      )
      episodeId = episode.rows[0].id

      await pool.query(
        `INSERT INTO episode_source (episode_id, provider, src, format, audio) VALUES ($1,'sun','sealed-sun-sub-v1','hls','sub')`,
        [episodeId]
      )
      await pool.query(
        `INSERT INTO episode_source (episode_id, provider, src, format, audio) VALUES ($1,'sun','sealed-sun-dub-v1','hls','dub')`,
        [episodeId]
      )
      const sub = await pool.query<{ id: number }>(
        `SELECT id FROM episode_source WHERE episode_id = $1 AND provider = 'sun' AND audio = 'sub'`,
        [episodeId]
      )
      subRowId = sub.rows[0].id
    })

    afterAll(async () => {
      if (!pool) return
      await pool.query('DELETE FROM anime WHERE mal_id = $1', [ANIME])
      await pool.end()
    })

    it('carries the playback columns with the expected types and nullability', async () => {
      const { rows } = await pool.query<{
        column_name: string
        data_type: string
        is_nullable: string
        column_default: string | null
      }>(
        `SELECT column_name, data_type, is_nullable, column_default
       FROM information_schema.columns
       WHERE table_name = 'episode_source'`
      )
      const byName = new Map(rows.map((row) => [row.column_name, row]))

      for (const name of [
        'id',
        'episode_id',
        'src',
        'provider',
        'server_name',
        'format',
        'quality',
        'audio',
        'headers',
        'priority',
      ]) {
        expect(byName.has(name)).toBe(true)
      }

      expect(byName.get('provider')).toMatchObject({
        data_type: 'text',
        is_nullable: 'NO',
      })
      expect(byName.get('server_name')).toMatchObject({
        data_type: 'text',
        is_nullable: 'YES',
      })
      expect(byName.get('format')).toMatchObject({
        data_type: 'text',
        is_nullable: 'NO',
      })
      expect(byName.get('quality')).toMatchObject({
        data_type: 'text',
        is_nullable: 'YES',
      })
      expect(byName.get('audio')).toMatchObject({
        data_type: 'text',
        is_nullable: 'NO',
      })
      expect(byName.get('headers')).toMatchObject({
        data_type: 'jsonb',
        is_nullable: 'YES',
      })
      expect(byName.get('priority')).toMatchObject({
        data_type: 'integer',
        is_nullable: 'NO',
        column_default: '100',
      })
      expect(byName.get('src')).toMatchObject({
        data_type: 'text',
        is_nullable: 'NO',
      })
    })

    it('replaces the (episode_id, src) unique index with (episode_id, provider, audio)', async () => {
      const { rows } = await pool.query<{
        indexname: string
        indexdef: string
      }>(
        `SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'episode_source'`
      )

      const newUnique = rows.find(
        (row) =>
          row.indexname === 'episode_source_episode_provider_audio_unique'
      )
      expect(newUnique).toBeDefined()
      expect(newUnique?.indexdef).toContain('CREATE UNIQUE INDEX')
      expect(newUnique?.indexdef.replace(/\s+/g, '')).toContain(
        '(episode_id,provider,audio)'
      )

      expect(
        rows.some((row) => row.indexname === 'episode_source_unique')
      ).toBe(false)
      expect(
        rows.some(
          (row) =>
            row.indexdef.includes('UNIQUE') &&
            row.indexdef.replace(/\s+/g, '').includes('(episode_id,src)')
        )
      ).toBe(false)
    })

    it('defaults priority to 100 when the writer omits it', async () => {
      const { rows } = await pool.query<{ priority: number }>(
        `SELECT priority FROM episode_source WHERE episode_id = $1 AND provider = 'sun' AND audio = 'dub'`,
        [episodeId]
      )
      expect(rows).toEqual([{ priority: 100 }])
    })

    it('upserts on (episode_id, provider, audio) and refreshes src in place', async () => {
      const upsert = await pool.query<{ id: number; src: string }>(
        `INSERT INTO episode_source (episode_id, provider, src, format, audio)
       VALUES ($1,'sun','sealed-sun-sub-v2','hls','sub')
       ON CONFLICT (episode_id, provider, audio) DO UPDATE SET src = EXCLUDED.src
       RETURNING id, src`,
        [episodeId]
      )

      expect(upsert.rows).toEqual([{ id: subRowId, src: 'sealed-sun-sub-v2' }])

      const count = await pool.query<{ count: string }>(
        `SELECT count(*) FROM episode_source WHERE episode_id = $1 AND provider = 'sun' AND audio = 'sub'`,
        [episodeId]
      )
      expect(count.rows[0].count).toBe('1')
    })

    it('keeps sub and dub rows independent for the same provider', async () => {
      const { rows } = await pool.query<{ audio: string; src: string }>(
        `SELECT audio, src FROM episode_source WHERE episode_id = $1 AND provider = 'sun' ORDER BY audio`,
        [episodeId]
      )
      expect(rows).toEqual([
        { audio: 'dub', src: 'sealed-sun-dub-v1' },
        { audio: 'sub', src: 'sealed-sun-sub-v2' },
      ])
    })

    it('no longer enforces (episode_id, src) uniqueness', async () => {
      await pool.query(
        `INSERT INTO episode_source (episode_id, provider, src, format, audio) VALUES ($1,'bee','shared-sealed-token','hls','sub')`,
        [episodeId]
      )
      await pool.query(
        `INSERT INTO episode_source (episode_id, provider, src, format, audio) VALUES ($1,'cog','shared-sealed-token','hls','sub')`,
        [episodeId]
      )

      const count = await pool.query<{ count: string }>(
        `SELECT count(*) FROM episode_source WHERE episode_id = $1 AND src = 'shared-sealed-token'`,
        [episodeId]
      )
      expect(count.rows[0].count).toBe('2')
    })
  }
)
