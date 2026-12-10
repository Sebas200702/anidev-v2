import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { db } = await import('@db/client')
const { manga } = await import('@db/schemas/manga')
const { buildMangaListSort } = await import(
  '@manga/repositories/manga-list/sort'
)

const toOrderSql = (filters: Parameters<typeof buildMangaListSort>[0]) =>
  db
    .select()
    .from(manga)
    .orderBy(...buildMangaListSort(filters))
    .toSQL()
    .sql.toLowerCase()

describe('buildMangaListSort — deterministic ordering', () => {
  it('orders by the requested field then the malId tiebreaker', () => {
    const sql = toOrderSql({ sort: 'title', order: 'asc' })
    expect(sql).toMatch(
      /order by "manga"\."title" asc nulls last, "manga"\."mal_id" asc/
    )
  })

  it('defaults to score desc, then rank, then malId', () => {
    const sql = toOrderSql({})
    expect(sql).toMatch(
      /order by "manga"\."score" desc nulls last, "manga"\."ranking" asc nulls last, "manga"\."mal_id" asc/
    )
  })

  it('ranks a search by best title tier, members, similarity, length', () => {
    const sql = toOrderSql({ query: 'berserk' })
    expect(sql).toMatch(/^select .* order by least\(/)
    expect(sql).toContain('"manga_title_synonym"')
    expect(sql).toMatch(
      /"manga"\."members" desc nulls last, greatest\(.*\) desc, length\("manga"\."title"\) asc, "manga"\."mal_id" asc$/
    )
  })

  it('keeps an explicit sort on a search', () => {
    expect(toOrderSql({ sort: 'score', query: 'berserk' })).toMatch(
      /order by "manga"\."score" desc nulls last/
    )
  })

  it('honors desc on year', () => {
    const sql = toOrderSql({ sort: 'year', order: 'desc' })
    expect(sql).toMatch(/order by "manga"\."year" desc nulls last/)
  })
})

describe('buildMangaListSort — NULLS LAST', () => {
  it('pins unscored manga last on the default score desc sort', () => {
    expect(toOrderSql({})).toMatch(
      /order by "manga"\."score" desc nulls last, "manga"\."ranking" asc nulls last, "manga"\."mal_id" asc/
    )
  })

  it.each(['asc', 'desc'] as const)(
    'pins null titles/years last when ordering %s',
    (order) => {
      expect(toOrderSql({ sort: 'year', order })).toContain(
        `"manga"."year" ${order} nulls last`
      )
    }
  )
})

describe('score ties', () => {
  it('breaks score ties by the MAL rank shown on the cards', () => {
    const sql = toOrderSql({ sort: 'score' })
    expect(sql).toMatch(
      /"score" desc nulls last, "[a-z_]+"\."ranking" asc nulls last, "[a-z_]+"\."mal_id" asc/
    )
  })

  it('keeps year and title ties on the id only', () => {
    expect(toOrderSql({ sort: 'year' }).split('order by')[1]).not.toContain(
      '"ranking"'
    )
  })
})
