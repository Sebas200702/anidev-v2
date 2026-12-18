import { describe, expect, it } from 'vitest'
import {
  BOTTOM_NAV_HIDE_DISTANCE,
  BOTTOM_NAV_REVEAL_AT,
  BOTTOM_NAV_SHOW_DISTANCE,
} from '@components/bottom-nav/constants'
import { isNavTabActive, stepBottomNav } from '@components/bottom-nav/state'

const DEEP = BOTTOM_NAV_REVEAL_AT + 500

describe('stepBottomNav', () => {
  it('stays shown near the top whatever the travel', () => {
    expect(
      stepBottomNav({ hidden: true, anchor: 0 }, BOTTOM_NAV_REVEAL_AT)
    ).toEqual({ hidden: false, anchor: BOTTOM_NAV_REVEAL_AT })
  })

  it('hides after scrolling down the hide distance', () => {
    const next = stepBottomNav(
      { hidden: false, anchor: DEEP },
      DEEP + BOTTOM_NAV_HIDE_DISTANCE
    )
    expect(next.hidden).toBe(true)
  })

  it('ignores a small downward drift while shown', () => {
    const next = stepBottomNav({ hidden: false, anchor: DEEP }, DEEP + 3)
    expect(next).toEqual({ hidden: false, anchor: DEEP })
  })

  it('accumulates slow downward travel across several steps', () => {
    let state = { hidden: false, anchor: DEEP }
    for (let top = DEEP; top <= DEEP + BOTTOM_NAV_HIDE_DISTANCE; top += 4) {
      state = stepBottomNav(state, top)
    }
    expect(state.hidden).toBe(true)
  })

  it('shows again after scrolling up the show distance', () => {
    const next = stepBottomNav(
      { hidden: true, anchor: DEEP },
      DEEP - BOTTOM_NAV_SHOW_DISTANCE
    )
    expect(next.hidden).toBe(false)
  })

  it('stays hidden on a small upward jitter and keeps following the furthest point down', () => {
    const jitter = stepBottomNav({ hidden: true, anchor: DEEP }, DEEP - 2)
    expect(jitter).toEqual({ hidden: true, anchor: DEEP })
    const down = stepBottomNav({ hidden: true, anchor: DEEP }, DEEP + 40)
    expect(down).toEqual({ hidden: true, anchor: DEEP + 40 })
  })

  it('follows the lowest point while shown so a reversal measures from it', () => {
    const up = stepBottomNav({ hidden: false, anchor: DEEP }, DEEP - 30)
    expect(up).toEqual({ hidden: false, anchor: DEEP - 30 })
  })
})

describe('isNavTabActive', () => {
  it('matches Home only on the exact root', () => {
    expect(isNavTabActive('/', ['/'], true)).toBe(true)
    expect(isNavTabActive('/anime/1/cowboy-bebop', ['/'], true)).toBe(false)
  })

  it('matches a section by prefix, search page included', () => {
    const match = ['/search/anime', '/anime']
    expect(isNavTabActive('/anime/1/cowboy-bebop', match)).toBe(true)
    expect(isNavTabActive('/search/anime', match)).toBe(true)
    expect(isNavTabActive('/search/manga', match)).toBe(false)
  })

  it('does not match a path that only shares a name prefix', () => {
    expect(isNavTabActive('/animex', ['/anime'])).toBe(false)
  })
})
