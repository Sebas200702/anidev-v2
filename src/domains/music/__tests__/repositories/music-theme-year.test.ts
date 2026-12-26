/**
 * SQL-generation tests of the theme year (the year of the song's anime): the
 * `year` / era filters, the `year` sort and the artist themes-by-year query.
 *
 * @module domains/music/__tests__/repositories/music-theme-year
 * @remarks Rendered offline: the database client records the query text.
 */
import { describe, expect, it, vi } from 'vitest'

const { query } = vi.hoisted(() => ({
  query: vi.fn(async (_config: { text: string }) => ({ rows: [] })),
}))

vi.mock('@db/client', async () => {
  const { drizzle } = await import('drizzle-orm/node-postgres')
  return { db: drizzle({ client: { query } as never }) }
})

const { and } = await import('drizzle-orm')
const { db } = await import('@db/client')
const { music } = await import('@db/schemas/music')
const { buildMusicListFilters, buildMusicListSort } = await import(
  '@music/repositories/music-list'
)
const { artistDetailRepository } = await import(
  '@music/repositories/artist-detail'
)

const whereSql = (filters: Parameters<typeof buildMusicListFilters>[0]) =>
  db
    .select({ id: music.id })
    .from(music)
    .where(and(...buildMusicListFilters(filters)))
    .toSQL()

const linked =
  /"music"\."id" in \(select "anime_music"\."music_id" from "anime_music" inner join "anime"/g

describe('music list — year of the anime', () => {
  it('keeps the songs of an anime of that year', () => {
    const { sql, params } = whereSql({ year: 2022 })

    expect(sql).toMatch(linked)
    expect(sql).toMatch(/"anime"\."year" = \$\d+/)
    expect(sql).not.toContain('release_date" >')
    expect(params).toContain(2022)
  })

  it('bounds both ends of a range on the same anime', () => {
    const { sql, params } = whereSql({ yearFrom: 2019, yearTo: 2021 })

    expect(sql.match(linked)).toHaveLength(1)
    expect(sql).toMatch(/"anime"\."year" >= \$\d+ and "anime"\."year" <= \$\d+/)
    expect(params).toEqual(expect.arrayContaining([2019, 2021]))
  })

  it.each([
    [{ yearFrom: 2019 }, '>=', '<='],
    [{ yearTo: 2021 }, '<=', '>='],
  ])('leaves the other end open for %o', (filters, used, unused) => {
    const { sql } = whereSql(filters)

    expect(sql).toContain(`"anime"."year" ${used} `)
    expect(sql).not.toContain(`"anime"."year" ${unused} `)
  })

  it('adds no year condition without a year', () => {
    expect(whereSql({ type: 'OP' }).sql).not.toContain('"anime"."year"')
  })

  it('sorts by the newest anime year, undated last, then id', () => {
    const { sql } = db
      .select({ id: music.id })
      .from(music)
      .orderBy(...buildMusicListSort({ sort: 'year' }))
      .toSQL()

    expect(sql).toMatch(
      /order by \(select max\("anime"\."year"\) from "anime_music"\s+inner join "anime"[\s\S]*where "anime_music"\."music_id" = "music"\."id"\) desc nulls last, "music"\."id" asc$/
    )
    expect(sql).not.toContain('release_date')
  })
})

describe('artistDetailRepository.getThemeYears', () => {
  it('groups the themes by the year of their anime', async () => {
    await artistDetailRepository.getThemeYears(7)

    const text = query.mock.calls[0]?.[0].text ?? ''
    expect(text).toMatch(/select \(select max\("anime"\."year"\)/)
    expect(text).toContain('"anime_music"."music_id" = "music"."id"')
    expect(text).toMatch(/group by 1 order by 1 asc nulls last$/)
    expect(text).not.toContain('release_date')
  })
})
