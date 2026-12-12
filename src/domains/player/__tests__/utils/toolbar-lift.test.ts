/**
 * Unit tests for the toolbar lift above the mini-player.
 *
 * @module domains/player/__tests__/utils/toolbar-lift
 */
import { getToolbarLift } from '@player/utils/toolbar-lift'
import { describe, expect, it } from 'vitest'

const viewport = { width: 1280, height: 800 }

describe('getToolbarLift', () => {
  it('clears a card in the bottom-right corner plus a gap', () => {
    const card = { top: 517, right: 1264, bottom: 784 }
    expect(getToolbarLift(card, viewport)).toBe(299)
  })

  it('does nothing when the card is elsewhere', () => {
    expect(
      getToolbarLift({ top: 500, right: 600, bottom: 784 }, viewport)
    ).toBe(0)
    expect(
      getToolbarLift({ top: 100, right: 1264, bottom: 300 }, viewport)
    ).toBe(0)
  })
})
