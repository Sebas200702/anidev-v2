import { describe, expect, it } from 'vitest'
import { getNextHeaderState } from '@components/header/state'

const LONG_PAGE = 2000

describe('getNextHeaderState', () => {
  it('stays full near the top', () => {
    expect(
      getNextHeaderState({
        state: 'full',
        scrollTop: 40,
        scrollRange: LONG_PAGE,
      })
    ).toBe('full')
  })

  it('condenses once the page passes the condense threshold', () => {
    expect(
      getNextHeaderState({
        state: 'full',
        scrollTop: 65,
        scrollRange: LONG_PAGE,
      })
    ).toBe('condensed')
  })

  it('stays condensed between both thresholds (hysteresis)', () => {
    expect(
      getNextHeaderState({
        state: 'condensed',
        scrollTop: 40,
        scrollRange: LONG_PAGE,
      })
    ).toBe('condensed')
  })

  it('expands again only close to the top', () => {
    expect(
      getNextHeaderState({
        state: 'condensed',
        scrollTop: 15,
        scrollRange: LONG_PAGE,
      })
    ).toBe('full')
  })

  it('never condenses a page too short to absorb the height change', () => {
    expect(
      getNextHeaderState({ state: 'full', scrollTop: 100, scrollRange: 120 })
    ).toBe('full')
  })

  it('keeps a condensed header whose range shrank by its own height change', () => {
    // Full range 170 condenses; the condensed page is ~100px shorter to scroll.
    expect(
      getNextHeaderState({
        state: 'condensed',
        scrollTop: 70,
        scrollRange: 100,
      })
    ).toBe('condensed')
  })

  it('expands a condensed header once the page truly lost its scroll room', () => {
    expect(
      getNextHeaderState({ state: 'condensed', scrollTop: 30, scrollRange: 40 })
    ).toBe('full')
  })
})
