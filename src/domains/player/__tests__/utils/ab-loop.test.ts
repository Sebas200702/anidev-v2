/**
 * Unit tests for the A-B loop rules.
 *
 * @module domains/player/__tests__/utils/ab-loop
 */
import {
  getLoopDelayMs,
  getLoopJump,
  isLoopActive,
  markLoopPoint,
  setLoopPoint,
} from '@player/utils/ab-loop'
import { describe, expect, it } from 'vitest'

describe('markLoopPoint', () => {
  it('marks A, then B, then clears', () => {
    const a = markLoopPoint({}, 42)
    expect(a).toEqual({ a: 42 })
    const both = markLoopPoint(a, 70)
    expect(both).toEqual({ a: 42, b: 70 })
    expect(isLoopActive(both)).toBe(true)
    expect(markLoopPoint(both, 80)).toEqual({})
  })

  it('moves A when B would be too close or before it', () => {
    expect(markLoopPoint({ a: 42 }, 42.2)).toEqual({ a: 42.2 })
    expect(markLoopPoint({ a: 42 }, 10)).toEqual({ a: 10 })
  })
})

describe('setLoopPoint', () => {
  it('sets A and keeps a valid B', () => {
    expect(setLoopPoint({ a: 10, b: 50 }, 'a', 20)).toEqual({ a: 20, b: 50 })
  })

  it('drops B when A passes it', () => {
    expect(setLoopPoint({ a: 10, b: 50 }, 'a', 60)).toEqual({ a: 60 })
  })

  it('needs A before B and a long enough span', () => {
    expect(setLoopPoint({}, 'b', 50)).toEqual({})
    expect(setLoopPoint({ a: 10 }, 'b', 10.1)).toEqual({ a: 10 })
    expect(setLoopPoint({ a: 10 }, 'b', 50)).toEqual({ a: 10, b: 50 })
  })
})

describe('getLoopJump', () => {
  it('jumps back to A at or after B', () => {
    expect(getLoopJump({ a: 10, b: 50 }, 50)).toBe(10)
    expect(getLoopJump({ a: 10, b: 50 }, 49.9)).toBeUndefined()
    expect(getLoopJump({ a: 10 }, 99)).toBeUndefined()
  })
})

describe('getLoopDelayMs', () => {
  it('counts the time to B at the playback rate', () => {
    expect(getLoopDelayMs({ a: 10, b: 50 }, 48, 1)).toBe(2000)
    expect(getLoopDelayMs({ a: 10, b: 50 }, 48, 2)).toBe(1000)
    expect(getLoopDelayMs({ a: 10, b: 50 }, 60, 1)).toBe(0)
    expect(getLoopDelayMs({ a: 10 }, 48, 1)).toBeUndefined()
  })
})
