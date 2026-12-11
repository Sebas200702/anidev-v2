/**
 * Unit tests pinning the `episode_source` playback schema (S-B, miruro
 * playback feature).
 *
 * @module lib/db/__tests__/episode-source-schema
 * @remarks
 * Asserts the Drizzle table definition through the ORM's public introspection
 * API (`getTableColumns` / `getTableConfig`): the playback columns (`provider`,
 * `server_name`, `format`, `quality`, `audio`, `headers`, `priority`), the
 * expanded unique key `(episode_id, provider, audio)`, and the removal of the
 * legacy `(episode_id, src)` uniqueness so scraper token refreshes can upsert
 * in place. Persistence semantics (defaults applied by PostgreSQL, upsert
 * behavior) live in the DB-gated integration spec
 * `episode-source-playback.integration.test.ts`.
 */
import { describe, expect, it } from 'vitest'
import { getTableColumns } from 'drizzle-orm'
import { getTableConfig } from 'drizzle-orm/pg-core'
import { episodeSource } from '@db/schemas/episode'

const columns = getTableColumns(episodeSource)
const { indexes } = getTableConfig(episodeSource)

describe('episode_source playback schema', () => {
  it('adds the playback columns after the legacy ones in ROADMAP order', () => {
    expect(Object.keys(columns)).toEqual([
      'id',
      'episodeId',
      'src',
      'provider',
      'serverName',
      'format',
      'quality',
      'audio',
      'headers',
      'priority',
      'audioLanguage',
      'hardsubLanguage',
    ])
  })

  it('types the columns as text, jsonb and integer', () => {
    expect(columns.id.columnType).toBe('PgSerial')
    expect(columns.episodeId.columnType).toBe('PgInteger')
    expect(columns.src.columnType).toBe('PgText')
    expect(columns.provider.columnType).toBe('PgText')
    expect(columns.serverName.columnType).toBe('PgText')
    expect(columns.format.columnType).toBe('PgText')
    expect(columns.quality.columnType).toBe('PgText')
    expect(columns.audio.columnType).toBe('PgText')
    expect(columns.headers.columnType).toBe('PgJsonb')
    expect(columns.priority.columnType).toBe('PgInteger')
  })

  it('keeps the committed nullability (nullable only where declared)', () => {
    expect(columns.id.notNull).toBe(true)
    expect(columns.episodeId.notNull).toBe(true)
    expect(columns.src.notNull).toBe(true)
    expect(columns.provider.notNull).toBe(true)
    expect(columns.serverName.notNull).toBe(false)
    expect(columns.format.notNull).toBe(true)
    expect(columns.quality.notNull).toBe(false)
    expect(columns.audio.notNull).toBe(true)
    expect(columns.headers.notNull).toBe(false)
    expect(columns.priority.notNull).toBe(true)
  })

  it('defaults priority to 100 and keeps every other column default-free', () => {
    expect(columns.priority.hasDefault).toBe(true)
    expect(columns.priority.default).toBe(100)
    expect(columns.id.hasDefault).toBe(true)
    for (const name of [
      'episodeId',
      'src',
      'provider',
      'serverName',
      'format',
      'quality',
      'audio',
      'headers',
    ] as const) {
      const column = columns[name]
      expect(column).toBeDefined()
      expect(column.hasDefault).toBe(false)
    }
  })

  it('expands the unique key to (episode_id, provider, audio)', () => {
    expect(indexes).toHaveLength(1)
    const unique = indexes[0]
    expect(unique.config.unique).toBe(true)
    expect(unique.config.name).toBe(
      'episode_source_episode_provider_audio_unique'
    )
    expect(
      unique.config.columns.flatMap((column) =>
        typeof column === 'string'
          ? [column]
          : 'name' in column
            ? [column.name]
            : []
      )
    ).toEqual(['episode_id', 'provider', 'audio'])
  })

  it('drops the legacy (episode_id, src) unique index', () => {
    expect(
      indexes.some((index) => index.config.name === 'episode_source_unique')
    ).toBe(false)
  })
})
