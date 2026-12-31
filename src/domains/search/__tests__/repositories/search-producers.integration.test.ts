/**
 * Integration tests for the studios and magazines searches against Postgres.
 *
 * @module domains/search/__tests__/repositories/search-producers.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`) and only meaningful on a catalog that holds the MAL
 * producers, where anime companies and manga magazines share numeric ids
 * (`569` = MAPPA + Comic Unreal, `11` = Madhouse + LaLa). On a catalog
 * without them (the E2E seed) the positive cases return early.
 */
import { beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('searchProducersRepository (integration)', () => {
  let repo: (typeof import('@search/repositories/search-producers'))['searchProducersRepository']

  beforeAll(async () => {
    await import('dotenv/config')
    repo = (await import('@search/repositories/search-producers'))
      .searchProducersRepository
  })

  const page = { page: 1, limit: 10 }
  const studios = async (query: string) =>
    (await repo.getStudios({ query, ...page })).map(({ name }) => name)
  const magazines = async (query: string) =>
    (await repo.getMagazines({ query, ...page })).map(({ name }) => name)

  it('names a merged id after its anime company, never its magazine', async (context) => {
    const mappa = await studios('mappa')
    if (mappa.length === 0) {
      context.skip()
      return
    }
    expect(mappa).toContain('MAPPA')
    expect(mappa).not.toContain('Comic Unreal')
    expect(await studios('big comic original')).toEqual([])
  })

  it('finds magazines by magazine titles only', async (context) => {
    const lala = await magazines('lala')
    if (lala.length === 0) {
      context.skip()
      return
    }
    expect(lala).toContain('LaLa')
    expect(await magazines('madhouse')).toEqual([])
  })

  it('browses studios by title count and narrows them with filters', async (context) => {
    // The E2E seed holds a few studios but not MAPPA's catalog.
    if ((await studios('mappa')).length === 0) {
      context.skip()
      return
    }
    const browse = await repo.getStudios(page)
    const works = browse.map((row) => row.works)
    expect(works).toEqual([...works].sort((a, b) => b - a))

    const filters = { minTitles: 20, decade: 2010 }
    const filtered = await repo.getStudios({ ...page, ...filters })
    const mappa = await repo.getStudios({ ...page, ...filters, query: 'mappa' })
    expect(mappa.map(({ name }) => name)).toContain('MAPPA')
    for (const { works, established } of filtered) {
      expect(works).toBeGreaterThanOrEqual(20)
      expect(established).toMatch(/201\d/)
    }
    const total = await repo.countStudios({ ...page, ...filters })
    expect(total).toBeLessThan(await repo.countStudios(page))
    expect(total).toBeGreaterThanOrEqual(filtered.length)
  })

  it('scopes studio titles and role to the requested roles', async (context) => {
    const [studio] = await repo.getStudios({ ...page, query: 'mappa' })
    if (!studio) {
      context.skip()
      return
    }
    const scoped = await repo.getStudios({
      ...page,
      query: 'mappa',
      role: ['licensor'],
    })
    expect(scoped.every(({ role }) => role === 'licensor')).toBe(true)
    expect(
      scoped.find(({ malId }) => malId === studio.malId)?.works ?? 0
    ).toBeLessThan(studio.works)
  })

  it('browses magazines and keeps only active ones on request', async (context) => {
    // The E2E seed holds no active magazine; only the MAL catalog does.
    if ((await magazines('lala')).length === 0) {
      context.skip()
      return
    }
    const all = await repo.countMagazines(page)
    const active = await repo.countMagazines({ ...page, active: true })
    expect(active).toBeGreaterThan(0)
    expect(active).toBeLessThan(all)
    const byName = await repo.getMagazines({ ...page, sort: 'name' })
    const names = byName.map(({ name }) => name.toLowerCase())
    expect(names).toEqual([...names].sort())
  })
})
