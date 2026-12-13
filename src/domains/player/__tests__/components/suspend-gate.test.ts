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
} from '../cast/helpers'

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
