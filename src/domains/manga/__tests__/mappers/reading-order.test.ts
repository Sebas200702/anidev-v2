import { mapReadingOrder } from '@manga/mappers/reading-order'
import type { MangaChainNode } from '@manga/types'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', APP_BASE_URL: 'http://localhost:4321' },
}))

const node = (
  malId: number,
  title: string,
  year: number,
  extra: Partial<MangaChainNode> = {}
): MangaChainNode => ({
  malId,
  title,
  titleEnglish: null,
  titleJapanese: null,
  type: 'manga',
  year,
  volumes: 17,
  publishedFrom: `${year}-01-01`,
  isAdult: false,
  animeTitle: null,
  animeTitleEnglish: null,
  ...extra,
})

const nodes = [
  node(3, 'JoJo Part 7: Steel Ball Run', 2004, { volumes: 24 }),
  node(2, 'JoJo Part 6: Stone Ocean', 1999),
  node(4, 'JoJo Part 8: JoJolion', 2011, { volumes: null }),
]

describe('mapReadingOrder', () => {
  it('walks both directions and orders by publication', () => {
    const order = mapReadingOrder(3, nodes, [
      { mangaId: 2, relatedId: 3 },
      { mangaId: 4, relatedId: 3 },
    ])
    expect(order.map((entry) => [entry.position, entry.malId])).toEqual([
      [1, 2],
      [2, 3],
      [3, 4],
    ])
    expect(order[1]).toMatchObject({
      isCurrent: true,
      meta: 'Manga · 2004 · 24 vol',
      href: '/manga/3/jojo-part-7-steel-ball-run',
    })
    expect(order[2]?.meta).toBe('Manga · 2011')
  })

  it('drops a link that holds an anime id of an unrelated manga', () => {
    const order = mapReadingOrder(
      2,
      [
        node(2, 'Berserk', 1989),
        node(33, 'Pita-Ten', 1999, { animeTitle: 'Kenpuu Denki Berserk' }),
        node(5, 'Berserk Prototype', 1988),
      ],
      [
        { mangaId: 2, relatedId: 33 },
        { mangaId: 2, relatedId: 5 },
      ]
    )
    expect(order.map(({ malId }) => malId)).toEqual([5, 2])
  })

  it('leaves adult titles out', () => {
    const order = mapReadingOrder(
      3,
      [
        node(3, 'JoJo Part 7', 2004),
        node(9, 'JoJo Adult', 2020, { isAdult: true }),
      ],
      [{ mangaId: 3, relatedId: 9 }]
    )
    expect(order).toEqual([])
  })

  it('is empty for a single title', () => {
    expect(mapReadingOrder(3, nodes, [])).toEqual([])
  })
})
