/**
 * The chapters published in a span of days.
 *
 * @module domains/manga/__tests__/repositories/manga-calendar-repository
 */
import { PgDialect } from 'drizzle-orm/pg-core'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const execute = vi.hoisted(() => vi.fn(async () => ({ rows: [] })))
vi.mock('@db/client', () => ({ db: { execute } }))

import { mangaCalendarRepository } from '@manga/repositories/manga-calendar'
import type { SQL } from 'drizzle-orm'

const query = async () => {
  await mangaCalendarRepository.findPublished('2026-12-21', '2026-12-27')
  const sent = (execute.mock.calls.at(-1) as unknown as [SQL])[0]
  const { sql, params } = new PgDialect().sqlToQuery(sent)
  return { sql: sql.replace(/\s+/g, ' '), params }
}

describe('mangaCalendarRepository.findPublished', () => {
  it('keeps the 40 most followed works of each day', async () => {
    const { sql, params } = await query()
    expect(sql).toContain(
      'row_number() OVER ( PARTITION BY c.published_at ORDER BY m.members DESC NULLS LAST, m.mal_id )'
    )
    expect(sql).toMatch(/r\.position <= \$\d+/)
    expect(params).toContain(40)
    expect(sql).not.toContain('LIMIT 400')
    expect(params).not.toContain(400)
  })

  it('counts every work of the day in the same scan', async () => {
    const { sql } = await query()
    const ranked = sql.slice(
      sql.indexOf('FROM (SELECT c.manga_id'),
      sql.indexOf(') r JOIN')
    )
    expect(ranked).toContain(
      'count(*) OVER (PARTITION BY c.published_at)::int AS day_total'
    )
    expect(sql).toContain('r.day_total AS "dayTotal"')
    expect(sql.match(/manga_chapter_info/g)).toHaveLength(1)
  })

  it('ranks only safe works, ordered by date then followers', async () => {
    const { sql } = await query()
    expect(sql).toMatch(/WHERE \(NOT m\.is_adult\) AND .+\) r JOIN/)
    expect(sql).toMatch(
      /ORDER BY r\.published_at, m\.members DESC NULLS LAST, m\.mal_id$/
    )
  })

  it('names the magazine from the work, never from shared producer ids', async () => {
    const { sql } = await query()
    expect(sql).toContain("NULLIF(m.serialization, '') AS magazine")
    expect(sql).not.toContain('producer_title')
    expect(sql).not.toContain('manga_producer')
  })

  it('drops reposts of finished works before ranking', async () => {
    const { sql, params } = await query()
    const ranked = sql.slice(
      sql.indexOf('row_number()'),
      sql.indexOf(') r JOIN')
    )
    expect(ranked).toMatch(
      /AND \(m\.status IS DISTINCT FROM 'finished' OR m\.published_to IS NULL OR c\.published_at <= m\.published_to \+ make_interval\(months => \$\d+\)\)/
    )
    expect(params).toContain(6)
  })
})
