/**
 * Every picture source `/media` reads must record its changes.
 *
 * @module domains/media/__tests__/repositories/picture-triggers
 * @remarks Reads the repositories' source, so a new table or column fails here
 * until the production SQL tracks it.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '../../repositories')
const SQL = readFileSync(
  join(__dirname, '../../../../../drizzle/manual/media-revision-prod.sql'),
  'utf8'
)
/** Read, but never the source of bytes a year-long URL serves. */
const NOT_PICTURES = ['episode', 'media-revision']

const sources = readdirSync(ROOT, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.ts'))
  .map((file) => readFileSync(join(ROOT, file), 'utf8'))

const tables = new Set(
  sources.flatMap((source) =>
    [...source.matchAll(/@db\/schemas\/([a-z-]+)'/g)].map(([, name]) => name)
  )
)

/** Arguments of the update trigger of `table` in the production SQL. */
const triggerOf = (table: string): string[] => {
  const statement = new RegExp(
    `AFTER UPDATE ON ${table}\\s[^;]*media_revision_track\\(([^)]*)\\)`
  ).exec(SQL)
  return statement?.[1].match(/[a-z_]+/g) ?? []
}

describe('picture tables of /media', () => {
  const tracked = [...tables].filter((name) => !NOT_PICTURES.includes(name))

  it.each(tracked)('%s has its triggers', (name) => {
    const table = name.replaceAll('-', '_')
    expect(triggerOf(table)).not.toEqual([])
    for (const event of ['INSERT', 'DELETE']) {
      expect(SQL).toContain(`AFTER ${event} ON ${table}\n`)
    }
    expect(SQL).toContain(`BEFORE TRUNCATE ON ${table}\n`)
  })

  it('watches every column read from the volume covers', () => {
    const read = sources.flatMap((source) =>
      [...source.matchAll(/mangaVolumeInfo\.(\w+)/g)].map(([, column]) =>
        column.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
      )
    )
    const watched = triggerOf('manga_volume_info')
    expect(read.length).toBeGreaterThan(0)
    expect(watched).toEqual(
      expect.arrayContaining(read.filter((column) => column !== 'id'))
    )
  })
})
