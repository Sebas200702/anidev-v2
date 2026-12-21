/**
 * Unit tests for the quick-search magazine rows.
 *
 * @module domains/search/__tests__/utils/search-rows-magazines
 */
import { describe, expect, it } from 'vitest'
import { toQuickRows } from '@search/utils/search-rows'

describe('toQuickRows — magazines', () => {
  it('maps a magazine with its best-known manga and title count', () => {
    const [row] = toQuickRows('magazines', [
      {
        malId: 11,
        name: 'LaLa',
        works: 412,
        topManga: { malId: 1, title: 'Natsume Yuujinchou' },
        imageUrl: '/media/studio/11/logo',
      },
    ])
    expect(row).toMatchObject({
      id: 'magazines-11',
      type: 'magazines',
      title: 'LaLa',
      subtitle: 'Natsume Yuujinchou',
      tag: 'MAGAZINE',
      meta: '412 MANGA',
      imageUrl: '/media/studio/11/logo',
      thumb: 'logo',
      href: '/magazine/11/lala',
    })
  })

  it('skips magazines without a name', () => {
    expect(toQuickRows('magazines', [{ malId: 1, works: 2 }])).toEqual([])
  })
})
