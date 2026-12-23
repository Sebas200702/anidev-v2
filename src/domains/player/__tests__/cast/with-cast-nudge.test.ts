/**
 * Tests that a room's small speed corrections get through the cast decorator.
 *
 * @module domains/player/__tests__/cast/with-cast-nudge
 */
import { withCast } from '@player/cast/engine'
import { describe, expect, it, vi } from 'vitest'
import { fakeBackend, fakeControl, fakeEngine, makeController } from './helpers'

describe('withCast nudge', () => {
  it('reaches the local engine while nothing is cast', () => {
    const { engine } = fakeEngine()
    engine.nudge = vi.fn()
    withCast(engine, makeController()).nudge?.(1.03)
    expect(engine.nudge).toHaveBeenCalledWith(1.03)
  })

  it('leaves the paused local video alone while casting', async () => {
    const { control } = fakeControl({ position: 100, isPlaying: true })
    const google = fakeBackend('google', async (_target, hooks) => {
      hooks.onConnected('Living room')
      return control
    })
    const controller = makeController(google.backend)
    const { engine } = fakeEngine()
    engine.nudge = vi.fn()
    const wrapped = withCast(engine, controller, () => 'https://anidev.app')
    controller.refresh()
    google.state.hooks?.onAvailability('unknown')
    await controller.toggle()
    wrapped.nudge?.(1.03)
    expect(engine.nudge).not.toHaveBeenCalled()
  })
})
