/**
 * Tests for the player menu placement decision.
 *
 * @module domains/player/__tests__/components/menu-placement
 */
import {
  computeMenuPosition,
  getMenuPositionClass,
} from '@player/components/TicketMenu/use-menu-placement'
import { describe, expect, it } from 'vitest'

const base = {
  triggerTop: 100,
  triggerBottom: 136,
  triggerLeft: 20,
  menuHeight: 320,
  menuWidth: 208,
  viewportHeight: 800,
  viewportWidth: 1200,
}

describe('computeMenuPosition', () => {
  it('opens downward when there is room below', () => {
    expect(computeMenuPosition(base)).toEqual({
      vertical: 'bottom',
      horizontal: 'left',
    })
  })

  it('flips upward near the viewport bottom', () => {
    const result = computeMenuPosition({
      ...base,
      triggerTop: 700,
      triggerBottom: 736,
    })
    expect(result.vertical).toBe('top')
  })

  it('stays downward when above has even less room', () => {
    const result = computeMenuPosition({
      ...base,
      triggerTop: 50,
      triggerBottom: 86,
      viewportHeight: 200,
    })
    expect(result.vertical).toBe('bottom')
  })

  it('aligns right when the menu crosses the right edge', () => {
    const result = computeMenuPosition({ ...base, triggerLeft: 1100 })
    expect(result.horizontal).toBe('right')
  })
})

describe('getMenuPositionClass', () => {
  it('maps positions to classes', () => {
    expect(getMenuPositionClass({ vertical: 'top', horizontal: 'right' })).toBe(
      'bottom-full mb-2 right-0'
    )
    expect(
      getMenuPositionClass({ vertical: 'bottom', horizontal: 'left' })
    ).toBe('top-full mt-2 left-0')
  })
})
