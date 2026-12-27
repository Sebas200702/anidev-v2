/**
 * The hand-run production SQL: rerun, undo and reapply.
 *
 * @module lib/db/__tests__/media-revision-scripts.integration
 * @remarks Opt-in (`RUN_DB_TESTS`). Builds its own database with bare picture
 * tables, and drops it.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Client as PgClient } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS
const NAME = 'media_revision_scripts'
const MEDIA = 'anime artist character episode magazine manga producer staff'

const read = (file: string) =>
  readFileSync(join(__dirname, '../../../../drizzle/manual', file), 'utf8')

/** One statement per call, as `psql` sends them: `$$` bodies stay whole. */
const statements = (sql: string): string[] => {
  const parts: string[] = []
  let open = ''
  for (const line of sql.split('\n')) {
    if (line.startsWith('--')) continue
    open += `${line}\n`
    const isQuoted = open.split('$$').length % 2 === 0
    if (isQuoted || !line.trimEnd().endsWith(';')) continue
    parts.push(open)
    open = ''
  }
  return parts
}

describe.skipIf(!enabled)('media_revision scripts (integration)', () => {
  let admin: PgClient
  let db: PgClient

  const run = async (file: string) => {
    for (const statement of statements(read(file))) await db.query(statement)
  }
  const baseline = async () => {
    const { rows } = await db.query(
      "SELECT revision FROM media_revision WHERE entity_type='*'"
    )
    return rows.map(({ revision }) => Number(revision))
  }

  beforeAll(async () => {
    await import('dotenv/config')
    const { Client } = await import('pg')
    admin = new Client({ connectionString: process.env.DATABASE_URL })
    await admin.connect()
    await admin.query(`DROP DATABASE IF EXISTS ${NAME} WITH (FORCE)`)
    await admin.query(`CREATE DATABASE ${NAME}`)
    const url = new URL(process.env.DATABASE_URL as string)
    url.pathname = `/${NAME}`
    db = new Client({ connectionString: url.href })
    await db.connect()
    for (const name of MEDIA.split(' ')) {
      const owner = `${name}_id`
      await db.query(
        `CREATE TABLE ${name}_media (id serial, ${owner} int, src text)`
      )
    }
    await db.query(
      'CREATE TABLE manga_volume_info (id serial, manga_id int, volume int, cover_url text)'
    )
  })

  afterAll(async () => {
    if (!admin) return
    await db.end()
    await admin.query(`DROP DATABASE IF EXISTS ${NAME} WITH (FORCE)`)
    await admin.end()
  })

  it('writes no baseline while a trigger is missing', async () => {
    await db.query('ALTER TABLE staff_media RENAME TO later')
    const install = statements(read('media-revision-prod.sql'))
    const failed: unknown[] = []
    for (const statement of install) {
      await db.query(statement).catch(async (error) => {
        failed.push(error)
        await db.query('ROLLBACK')
      })
    }
    expect(failed.length).toBeGreaterThan(0)
    expect(await baseline()).toEqual([])
    await db.query('ALTER TABLE later RENAME TO staff_media')
  })

  it('installs on a rerun, keeps its baseline, and never reuses it', async () => {
    await run('media-revision-prod.sql')
    const [installed] = await baseline()
    await run('media-revision-prod.sql')
    expect(await baseline()).toEqual([installed])

    await run('media-revision-undo.sql')
    await run('media-revision-undo.sql')
    await db.query("INSERT INTO staff_media (staff_id, src) VALUES (1, 'a')")
    await run('media-revision-prod.sql')
    const [again] = await baseline()
    expect(again).toBeGreaterThan(installed)
  })
})
