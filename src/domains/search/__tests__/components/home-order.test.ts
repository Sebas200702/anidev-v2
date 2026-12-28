/**
 * The order of the home sections (S14).
 *
 * @module domains/search/__tests__/components/home-order
 */
import { describe, expect, it } from 'vitest'
import { arrangeHomeOrder, getDiscordSlot } from '@search/utils/home-order'

const item = (group: string, key = group) => ({ group, key })
const shelves = ['a', 'b', 'c', 'd'].map((key) => item('shelf', key))
const features = ['dossier', 'banner', 'spotlight'].map((key) => item(key))
const keys = (list: { key: string }[]) => list.map(({ key }) => key)

describe('arrangeHomeOrder', () => {
  it('places shelf, spotlight, shelf, banner, dossier, then the rest', () => {
    const sections = arrangeHomeOrder([...shelves, ...features], () => 0.99)

    expect(keys(sections)).toEqual([
      'a',
      'spotlight',
      'b',
      'banner',
      'dossier',
      'c',
      'd',
    ])
  })

  it('draws which shelf takes each place', () => {
    const first = keys(arrangeHomeOrder(shelves, () => 0))
    const second = keys(arrangeHomeOrder(shelves, () => 0.99))

    expect(first).not.toEqual(second)
    expect([...first].sort()).toEqual(second)
  })

  it('skips a missing block without moving the others', () => {
    const sections = arrangeHomeOrder(
      [...shelves.slice(0, 1), item('banner')],
      () => 0
    )

    expect(keys(sections)).toEqual(['a', 'banner'])
  })
})

describe('getDiscordSlot', () => {
  it('goes right before Trending now', () => {
    const sections = arrangeHomeOrder([...shelves, ...features], () => 0.99)

    expect(getDiscordSlot(sections)).toBe(4)
  })

  it('goes after Recommended when there is no Trending now', () => {
    const sections = arrangeHomeOrder(
      [...shelves, item('spotlight'), item('banner')],
      () => 0.99
    )

    expect(getDiscordSlot(sections)).toBe(4)
  })

  it('closes a short list', () => {
    expect(getDiscordSlot([item('shelf')])).toBe(1)
  })
})
