/**
 * Unit tests for {@link pickHomePosterWall}.
 *
 * @module domains/search/__tests__/utils/home-poster-wall
 */
import { describe, expect, it } from 'vitest'
import type { HomeSection } from '@search/services/home-sections'
import { pickHomePosterWall } from '@search/utils/home-poster-wall'

const shelf = (kind: string, ids: number[]) =>
  ({
    group: 'shelf',
    shelf: {
      kind,
      items: ids.map((malId) => ({
        malId,
        title: `t${malId}`,
        imageUrl: `/media/anime/${malId}/poster`,
      })),
    },
  }) as unknown as HomeSection

describe('pickHomePosterWall', () => {
  it('takes anime posters across shelves, once each, up to the count', () => {
    const sections = [
      shelf('anime', [1, 2]),
      shelf('manga', [9]),
      shelf('anime', [2, 3, 4]),
    ]

    expect(pickHomePosterWall(sections, 3).map(({ title }) => title)).toEqual([
      't1',
      't2',
      't3',
    ])
  })
})
