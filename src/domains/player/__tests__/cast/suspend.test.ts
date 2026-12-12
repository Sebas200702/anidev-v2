/**
 * Tests for suspending the enhancement pipeline while casting.
 *
 * @module domains/player/__tests__/cast/suspend
 */
import { bindEnhancerSuspend } from '@player/cast/state'
import { createCastController } from '@player/cast/controller'
import { describe, expect, it, vi } from 'vitest'
import { fakeBackend, fakeControl, targetOf } from './helpers'

describe('bindEnhancerSuspend', () => {
  it('suspends while a TV plays and resumes when the session ends', async () => {
    const google = fakeBackend('google', async (_t, hooks) => {
      hooks.onConnected('Sala')
      return fakeControl().control
    })
    const controller = createCastController({ backends: [google.backend] })
    controller.bind(() => targetOf())
    controller.refresh()
    google.state.hooks?.onAvailability('unknown')
    const enhancer = { suspend: vi.fn() }
    const unbind = bindEnhancerSuspend(controller.store, enhancer)
    expect(enhancer.suspend).toHaveBeenLastCalledWith(false)

    await controller.toggle()
    expect(enhancer.suspend).toHaveBeenLastCalledWith(true)
    await controller.toggle()
    expect(enhancer.suspend).toHaveBeenLastCalledWith(false)

    unbind()
    const calls = enhancer.suspend.mock.calls.length
    await controller.toggle()
    expect(enhancer.suspend).toHaveBeenCalledTimes(calls)
  })
})
