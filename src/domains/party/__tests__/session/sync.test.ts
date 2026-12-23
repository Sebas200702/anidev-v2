/**
 * @module domains/party/__tests__/session/sync.test
 */
import { pickOffset } from '@party/session/clock'
import { planSync } from '@party/session/plan-sync'
import { describe, expect, it } from 'vitest'

const base = { rate: 1, isNudging: false, canNudge: true }

describe('planSync', () => {
  it.each([
    [0.02, 'none'],
    [0.2, 'nudge'],
    [-0.2, 'nudge'],
    [0.7, 'seek'],
    [-3, 'seek'],
  ])('a gap of %s s asks for %s', (gap, type) => {
    expect(planSync({ ...base, gap }).type).toBe(type)
  })

  it('goes faster when behind and slower when ahead, on top of the speed', () => {
    expect(planSync({ ...base, gap: 0.2, rate: 2 })).toEqual({
      type: 'nudge',
      rate: 2.06,
    })
    expect(planSync({ ...base, gap: -0.2 })).toEqual({
      type: 'nudge',
      rate: 0.97,
    })
  })

  it('keeps nudging until really close', () => {
    expect(planSync({ ...base, gap: 0.04 }).type).toBe('none')
    expect(planSync({ ...base, gap: 0.04, isNudging: true }).type).toBe('nudge')
  })

  it('only jumps, and later, when the engine cannot be nudged', () => {
    expect(planSync({ ...base, gap: 0.7, canNudge: false }).type).toBe('none')
    expect(planSync({ ...base, gap: 1.2, canNudge: false }).type).toBe('seek')
  })
})

describe('pickOffset', () => {
  it('trusts the fastest round trip', () => {
    expect(
      pickOffset([
        { sentAt: 0, receivedAt: 400, serverTime: 9000 },
        { sentAt: 1000, receivedAt: 1020, serverTime: 6010 },
      ])
    ).toBe(5000)
  })
})
