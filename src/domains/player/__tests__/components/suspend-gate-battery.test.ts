/**
 * @module domains/player/__tests__/components/suspend-gate-battery
 */
import { createSuspendGate } from '@player/components/EnhanceHost/suspend-gate'
import { describe, expect, it, vi } from 'vitest'

describe('suspend gate on battery', () => {
  it('keeps the filters off on battery and lets them back when plugged in', () => {
    const apply = vi.fn()
    const gate = createSuspendGate(apply)
    gate.setBattery(true)
    expect(apply).toHaveBeenLastCalledWith(true)
    gate.setBattery(false)
    expect(apply).toHaveBeenLastCalledWith(false)
  })

  it('stays suspended while another reason holds', () => {
    const apply = vi.fn()
    const gate = createSuspendGate(apply)
    gate.setPip(true)
    gate.setBattery(true)
    gate.setBattery(false)
    expect(apply).toHaveBeenLastCalledWith(true)
  })
})
