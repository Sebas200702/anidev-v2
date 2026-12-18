import { describe, expect, it } from 'vitest'
import { splitPositions } from '@people/components/credit-row/helpers'
import {
  getPageCount,
  getPageHref,
  parsePage,
} from '@people/components/page-nav/helpers'
import {
  getRoleLine,
  getRolePrefix,
} from '@people/components/role-card/helpers'

describe('card and list helpers', () => {
  it('splits and dedupes the joined positions of a credit', () => {
    expect(splitPositions(['Director, Script', 'Script', ' '])).toEqual([
      'Director',
      'Script',
    ])
  })

  it('builds the role line from the best-known anime', () => {
    const voice = {
      character: { malId: 1, name: 'Okabe', imageUrl: 'x' },
      language: 'English',
      anime: [
        {
          malId: 1,
          title: 'Steins;Gate',
          imageUrl: 'x',
          role: 'Main' as const,
        },
      ],
    }
    expect(getRoleLine(voice, false)).toBe('Main · Steins;Gate')
    expect(getRoleLine(voice, true)).toBe('English · Main · Steins;Gate')
    expect(getRoleLine({ ...voice, anime: [] }, false)).toBe('')
    expect(getRolePrefix(voice, false)).toBe('Main')
    expect(getRolePrefix(voice, true)).toBe('English · Main')
    expect(getRolePrefix({ ...voice, anime: [] }, false)).toBe('')
    expect(getRolePrefix({ ...voice, anime: [] }, true)).toBe('English')
  })

  it('pages with ?page and clamps bad input to page 1', () => {
    expect(getPageCount(0, 48)).toBe(1)
    expect(getPageCount(100, 48)).toBe(3)
    expect(getPageHref('/x', 1)).toBe('/x')
    expect(getPageHref('/x', 2)).toBe('/x?page=2')
    expect(parsePage('3')).toBe(3)
    expect([
      parsePage(null),
      parsePage('0'),
      parsePage('x'),
      parsePage('1.5'),
    ]).toEqual([1, 1, 1, 1])
  })
})
