/**
 * Tests for the local video after "Stop casting" (S15).
 *
 * @module domains/player/__tests__/cast/stop-casting-resume
 */
import { withCast } from '@player/cast/engine'
import { describe, expect, it, vi } from 'vitest'
import { fakeBackend, fakeControl, fakeEngine, makeController } from './helpers'

const ORIGIN = () => 'https://anidev.app'

/** A TV session whose player resets (paused, position 0) once it is ended. */
const connect = async (isPlaying: boolean) => {
  const fake = fakeControl({ position: 321, isPlaying })
  fake.control.end = vi.fn(() => {
    fake.current.isPlaying = false
    fake.current.position = 0
  })
  const google = fakeBackend('google', async (_t, hooks) => {
    hooks.onConnected('Living room')
    return fake.control
  })
  const controller = makeController(google.backend)
  const local = fakeEngine()
  const wrapped = withCast(local.engine, controller, ORIGIN)
  controller.refresh()
  google.state.hooks?.onAvailability('unknown')
  await controller.toggle()
  return { controller, local, wrapped }
}

describe('withCast after Stop casting (S15)', () => {
  it('plays on from the TV position when the TV was playing', async () => {
    const { controller, local } = await connect(true)
    await controller.toggle()
    expect(local.engine.seek).toHaveBeenCalledWith(321)
    expect(local.engine.play).toHaveBeenCalled()
  })

  it('stays paused when the TV was paused', async () => {
    const { controller, local } = await connect(false)
    await controller.toggle()
    expect(local.engine.seek).toHaveBeenCalledWith(321)
    expect(local.engine.play).not.toHaveBeenCalled()
  })

  it('does not throw when the browser refuses to play', async () => {
    const { controller, local } = await connect(true)
    local.engine.play = vi.fn(async () => {
      throw new DOMException('blocked', 'NotAllowedError')
    })
    await expect(controller.toggle()).resolves.toBeUndefined()
    await Promise.resolve()
    expect(local.engine.play).toHaveBeenCalled()
  })

  it('does not throw when play throws synchronously', async () => {
    const { controller, local } = await connect(true)
    local.engine.play = vi.fn(() => {
      throw new Error('boom')
    }) as never
    await expect(controller.toggle()).resolves.toBeUndefined()
  })
})
