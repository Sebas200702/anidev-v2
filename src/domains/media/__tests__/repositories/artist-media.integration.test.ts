/**
 * The reading rule of entity images against a real Postgres.
 *
 * @module domains/media/__tests__/repositories/artist-media.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Self-seeding in a reserved id range (`999_004_xxx`);
 * fixtures are removed in `afterAll`.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'
import { untag } from '@media/__tests__/support/untag'

const enabled = !!process.env.RUN_DB_TESTS

const ARTIST = 999_004_101
const STAFF = 999_004_201
const CHAR = 999_004_301
const NAME = 'E2E Artist Media Zzyzx'
const src = (name: string) => `https://upload.wikimedia.org/${name}.jpg`

describe.skipIf(!enabled)('entity images (integration)', () => {
  let pool: PgPool

  const insert = async (table: string, column: string, id: number) => {
    const { rows } = await pool.query(
      `INSERT INTO ${table} (${column}, media_type, src, size)
       VALUES ($1,'poster',$2,'large'), ($1,'poster',$3,'large')
       RETURNING id`,
      [id, src('first'), src('second')]
    )
    await pool.query(`UPDATE ${table} SET duplicate_of = $1 WHERE id = $2`, [
      rows[1].id,
      rows[0].id,
    ])
    return rows.map((row) => row.id as number)
  }
  let artistRows: number[]

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query('INSERT INTO artist (id, name) VALUES ($1,$2)', [
      ARTIST,
      NAME,
    ])
    await pool.query(
      "INSERT INTO staff (mal_id, name) VALUES ($1,'E2E Artist Media Staff')",
      [STAFF]
    )
    await pool.query(
      "INSERT INTO character (mal_id, name) VALUES ($1,'E2E Artist Media Char')",
      [CHAR]
    )
    artistRows = await insert('artist_media', 'artist_id', ARTIST)
    await insert('staff_media', 'staff_id', STAFF)
    await insert('character_media', 'character_id', CHAR)
  })

  afterAll(async () => {
    if (!pool) return
    await pool.query('DELETE FROM artist WHERE id = $1', [ARTIST])
    await pool.query('DELETE FROM staff WHERE mal_id = $1', [STAFF])
    await pool.query('DELETE FROM character WHERE mal_id = $1', [CHAR])
    await pool.end()
  })

  it('leaves a duplicate out of every gallery and keeps the /media rows', async () => {
    const { artistMediaRepository } = await import(
      '@media/repositories/artist-media'
    )
    const { staffMediaRepository } = await import(
      '@media/repositories/staff-media'
    )
    const { characterMediaRepository } = await import(
      '@media/repositories/character-media'
    )
    const { mapEntityGallery } = await import('@media/mappers/entity-gallery')

    const galleries = [
      ['artist', await artistMediaRepository.getMediaByArtistId(ARTIST)],
      ['staff', await staffMediaRepository.getMediaByStaffId(STAFF)],
      ['character', await characterMediaRepository.getMediaByCharacterId(CHAR)],
    ] as const

    for (const [entity, rows] of galleries) {
      const urls = mapEntityGallery(entity, 1, rows).map((i) => i.url)
      expect(untag(urls)).toEqual([
        `/media/${entity}/1/poster/large/2?source=custom&r=2`,
      ])
    }
    expect(
      await artistMediaRepository.getMediaByEntityAndType({
        artistId: ARTIST,
        mediaType: 'poster',
      })
    ).toHaveLength(2)
  })

  it('gives the artist page and the cards the artist own posters', async () => {
    const { artistDetailRepository } = await import(
      '@music/repositories/artist-detail'
    )
    const { searchPreviewRepository } = await import(
      '@search/repositories/search-preview'
    )
    const expected = [
      expect.objectContaining({ id: artistRows[0] }),
      expect.objectContaining({ id: artistRows[1], duplicateOf: null }),
    ]

    const detail = await artistDetailRepository.getArtist(ARTIST)
    expect(detail?.media).toEqual(expected)
    const preview = await searchPreviewRepository.getPreviewRow(
      'artists',
      ARTIST
    )
    expect(preview).toMatchObject({ media: expected })
  })

  it('runs the artist list queries with the images column', async () => {
    const { db } = await import('@db/client')
    const { artistPickSql } = await import(
      '@search/repositories/home-trending/sql-people'
    )
    const { artistSearchRepository } = await import(
      '@music/repositories/artist-search'
    )

    await expect(db.execute(artistPickSql())).resolves.toBeDefined()
    await expect(
      artistSearchRepository.search({ query: NAME, page: 1, limit: 1 })
    ).resolves.toEqual([])
  })
})
