/**
 * Unit tests for the order path note.
 *
 * @module shared/__tests__/components/order-path-note
 */
import { getOrderPathNote } from '@components/order-path/helpers'
import { describe, expect, it } from 'vitest'

const entry = (position: number, isCurrent = false) => ({
  position,
  href: '#',
  title: `Title ${position}`,
  imageUrl: '',
  meta: '',
  isCurrent,
})

describe('getOrderPathNote', () => {
  it('places the current title in the order', () => {
    expect(
      getOrderPathNote([entry(1), entry(2, true)], 'publication order')
    ).toBe("You're on 2 of 2, in publication order")
  })

  it('counts the titles when none is current', () => {
    expect(getOrderPathNote([entry(1), entry(2)], 'airing order')).toBe(
      '2 titles, in airing order'
    )
  })
})
