import { describe, expect, it } from 'vitest'
import { getNextHeaderState } from '@layouts/components/header/state'

const LONG_PAGE = 2000

type HeaderState = Parameters<typeof getNextHeaderState>[0]['state']

describe('getNextHeaderState', () => {
  it.each<[string, HeaderState, number, number, HeaderState]>([
    ['stays full near the top', 'full', 40, LONG_PAGE, 'full'],
    [
      'condenses once the page passes the condense threshold',
      'full',
      65,
      LONG_PAGE,
      'condensed',
    ],
    [
      'stays condensed between both thresholds (hysteresis)',
      'condensed',
      40,
      LONG_PAGE,
      'condensed',
    ],
    ['expands again only close to the top', 'condensed', 15, LONG_PAGE, 'full'],
    [
      'never condenses a page too short to absorb the height change',
      'full',
      100,
      120,
      'full',
    ],
    // Full range 170 condenses; the condensed page is ~100px shorter to scroll.
    [
      'keeps a condensed header whose range shrank by its own height change',
      'condensed',
      70,
      100,
      'condensed',
    ],
    [
      'expands a condensed header once the page truly lost its scroll room',
      'condensed',
      30,
      40,
      'full',
    ],
  ])('%s', (_title, state, scrollTop, scrollRange, expected) => {
    expect(getNextHeaderState({ state, scrollTop, scrollRange })).toBe(expected)
  })
})
