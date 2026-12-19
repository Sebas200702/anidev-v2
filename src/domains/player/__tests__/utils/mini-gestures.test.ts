/**
 * Unit tests for the item route and the swipe gestures of the mini-player.
 *
 * @module domains/player/__tests__/utils/mini-gestures
 */
import { getItemRoute } from '@player/utils/item-route'
import { getSwipeAction } from '@player/utils/swipe'
import { describe, expect, it } from 'vitest'
import { makeItem } from '@player/__tests__/helpers/queue'

describe('getItemRoute', () => {
  it('points an episode to its watch page', () => {
    const item = {
      ...makeItem('e'),
      kind: 'episode',
      payload: { malId: 52991, episodeId: 'x', number: 3 },
    } as never
    expect(getItemRoute(item)).toBe('/anime/52991/episode/3')
  })

  it('points a manga chapter to its reader', () => {
    const item = {
      ...makeItem('m'),
      kind: 'manga',
      payload: {
        sourceId: 's',
        mangaId: '77',
        chapterId: 'c9',
        language: 'es',
      },
    } as never
    expect(getItemRoute(item)).toBe('/manga/77/chapter/c9')
  })

  it('opens a track on its music page', () => {
    expect(getItemRoute(makeItem('a'))).toBe('/music/1/a')
  })
})

describe('getSwipeAction', () => {
  it('closes on a long downward swipe and expands on an upward one', () => {
    expect(getSwipeAction(5, 80)).toBe('close')
    expect(getSwipeAction(-5, -80)).toBe('expand')
  })

  it('ignores short or mostly horizontal movements', () => {
    expect(getSwipeAction(0, 30)).toBeUndefined()
    expect(getSwipeAction(120, 80)).toBeUndefined()
  })
})
