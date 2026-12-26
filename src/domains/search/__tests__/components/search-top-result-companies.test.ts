/**
 * Unit tests for the studio and magazine top result parts.
 *
 * @module domains/search/__tests__/components/search-top-result-companies
 */
import { describe, expect, it } from 'vitest'
import { PARTS_COMPANIES } from '@search/components/search-top-result/parts-companies'

const row = () =>
  ({ id: 'magazines-11', title: 'Kodansha', href: '/x' }) as never
const work = { malId: 1, title: 'A', imageUrl: '/a.webp' }
const p = (preview: Record<string, unknown>) => preview as never

describe('PARTS_COMPANIES', () => {
  it('studios: established year, notable works and the full list', () => {
    const parts = PARTS_COMPANIES.studios(
      row(),
      p({ established: 'May 1972', notableWorks: [work], studioWorks: 300 }),
      {}
    )
    expect(parts.metric).toEqual({ value: '1972', label: 'Established' })
    expect(parts.actions).toEqual([{ label: 'All 300 titles', href: '/x' }])
    const noYear = PARTS_COMPANIES.studios(
      row(),
      p({ established: null, notableWorks: [], studioWorks: 0 }),
      {}
    )
    expect(noYear).toMatchObject({ metric: undefined, context: undefined })
    expect(PARTS_COMPANIES.studios(row(), undefined, {}).actions).toEqual([])
  })

  it('magazines: first year, top manga and the browse link', () => {
    const parts = PARTS_COMPANIES.magazines(
      row(),
      p({
        firstYear: 1990,
        topManga: [work, { ...work, malId: 2, title: 'B' }],
        works: 12,
      }),
      {}
    )
    expect(parts.metric).toEqual({ value: '1990', label: 'Since' })
    expect(parts.context?.items.map(({ href }) => href)).toEqual([
      '/manga/1/a',
      '/manga/2/b',
    ])
    expect(parts.actions?.[0]).toEqual({
      label: 'Browse 12 manga',
      href: '/search/manga/magazine-11',
    })
    const bare = PARTS_COMPANIES.magazines(row(), undefined, {})
    expect(bare.actions?.[0]?.label).toBe('Browse manga')
  })
})
