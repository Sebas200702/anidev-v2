/**
 * Tests for the filter suspension while casting or playing remotely.
 *
 * @module domains/player/__tests__/components/suspend-gate
 */
import { bindEnhancerSuspend } from '@player/cast/state'
import { createSuspendGate } from '@player/components/EnhanceHost/suspend-gate'
import { describe, expect, it, vi } from 'vitest'
import {
  fakeBackend,
  fakeControl,
  makeController,
  targetOf,
} from '@player/__tests__/cast/helpers'

describe('createSuspendGate', () => {
  it('stays suspended while either reason is active', () => {
    const apply = vi.fn()
    const gate = createSuspendGate(apply)
    gate.setCasting(true)
    gate.setRemote(true)
    gate.setCasting(false)
    expect(apply).toHaveBeenLastCalledWith(true)
    gate.setRemote(false)
    expect(apply).toHaveBeenLastCalledWith(false)
  })

  it('reports another screen only for casting or remote playback', () => {
    const report = vi.fn()
    const gate = createSuspendGate(vi.fn(), report)
    gate.setBattery(true)
    expect(report).toHaveBeenLastCalledWith({
      isRemote: false,
      isBatteryPaused: true,
    })
    gate.setBattery(false)
    gate.setPip(true)
    expect(report).toHaveBeenLastCalledWith({
      isRemote: false,
      isBatteryPaused: false,
    })
    gate.setCasting(true)
    expect(report).toHaveBeenLastCalledWith({
      isRemote: true,
      isBatteryPaused: false,
    })
  })

  it('suspends while the Document PiP window is open and resumes on close', () => {
    const apply = vi.fn()
    const gate = createSuspendGate(apply)
    gate.setPip(true)
    expect(apply).toHaveBeenLastCalledWith(true)
    gate.setPip(false)
    expect(apply).toHaveBeenLastCalledWith(false)
  })

  it('keeps casting or remote playback suspended after PiP closes', () => {
    const apply = vi.fn()
    const gate = createSuspendGate(apply)
    gate.setCasting(true)
    gate.setPip(true)
    gate.setPip(false)
    expect(apply).toHaveBeenLastCalledWith(true)
    gate.setCasting(false)
    gate.setRemote(true)
    gate.setPip(true)
    gate.setPip(false)
    expect(apply).toHaveBeenLastCalledWith(true)
  })

  it('suspends the enhancer when a cast session starts and resumes on stop', async () => {
    const google = fakeBackend('google', async (_t, hooks) => {
      hooks.onConnected('Living room')
      return fakeControl().control
    })
    const controller = makeController(google.backend)
    controller.bind('episode', () => targetOf())
    controller.refresh()
    google.state.hooks?.onAvailability('unknown')
    const suspend = vi.fn()
    const gate = createSuspendGate(suspend)
    bindEnhancerSuspend(controller.store, { suspend: gate.setCasting })
    await controller.toggle()
    expect(suspend).toHaveBeenLastCalledWith(true)
    await controller.toggle()
    expect(suspend).toHaveBeenLastCalledWith(false)
  })
})
