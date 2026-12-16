/**
 * Unit tests for the pure reorder geometry of the queue.
 *
 * @module domains/player/__tests__/utils/queue-reorder
 */
import {
  getDropIndex,
  getKeyboardTarget,
  getScrollStep,
} from '@player/utils/queue-reorder'
import { describe, expect, it } from 'vitest'

describe('getDropIndex', () => {
  const middles = [20, 80, 140]

  it('counts the rows whose middle is above the pointer', () => {
    expect(getDropIndex(middles, 0)).toBe(0)
    expect(getDropIndex(middles, 50)).toBe(1)
    expect(getDropIndex(middles, 100)).toBe(2)
    expect(getDropIndex(middles, 500)).toBe(3)
  })

  it('is zero for an empty list', () => {
    expect(getDropIndex([], 10)).toBe(0)
  })
})

describe('getScrollStep', () => {
  it('scrolls up near the top edge and down near the bottom edge', () => {
    expect(getScrollStep(105, 100, 500)).toBeLessThan(0)
    expect(getScrollStep(495, 100, 500)).toBeGreaterThan(0)
  })

  it('scrolls faster the closer the pointer is to the edge', () => {
    expect(Math.abs(getScrollStep(101, 100, 500))).toBeGreaterThan(
      Math.abs(getScrollStep(130, 100, 500))
    )
  })

  it('does not scroll in the middle of the area', () => {
    expect(getScrollStep(300, 100, 500)).toBe(0)
  })
})

describe('getKeyboardTarget', () => {
  it('moves one place with Alt+Up and Alt+Down', () => {
    expect(getKeyboardTarget(2, 5, 'ArrowUp')).toBe(1)
    expect(getKeyboardTarget(2, 5, 'ArrowDown')).toBe(3)
  })

  it('stays put at the ends of the list', () => {
    expect(getKeyboardTarget(0, 5, 'ArrowUp')).toBeUndefined()
    expect(getKeyboardTarget(4, 5, 'ArrowDown')).toBeUndefined()
  })
})
