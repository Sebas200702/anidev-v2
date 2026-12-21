/**
 * @module domains/player/__tests__/utils/battery
 */
import { watchOnBattery } from '@player/utils/battery'
import { describe, expect, it, vi } from 'vitest'

const makeBattery = (charging: boolean) => {
  const target = new EventTarget() as EventTarget & { charging: boolean }
  target.charging = charging
  return target
}

describe('watchOnBattery', () => {
  it('reports battery while not charging, and the plug-in after', async () => {
    const battery = makeBattery(false)
    const onChange = vi.fn()
    watchOnBattery(onChange, { getBattery: async () => battery })
    await Promise.resolve()
    expect(onChange).toHaveBeenLastCalledWith(true)
    battery.charging = true
    battery.dispatchEvent(new Event('chargingchange'))
    expect(onChange).toHaveBeenLastCalledWith(false)
  })

  it('reports nothing where the browser cannot tell', async () => {
    const onChange = vi.fn()
    watchOnBattery(onChange, {})
    await Promise.resolve()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('stops reporting once stopped', async () => {
    const battery = makeBattery(true)
    const onChange = vi.fn()
    const stop = watchOnBattery(onChange, { getBattery: async () => battery })
    await Promise.resolve()
    stop()
    battery.dispatchEvent(new Event('chargingchange'))
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})
