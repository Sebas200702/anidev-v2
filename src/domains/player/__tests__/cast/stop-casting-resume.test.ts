/**
 * Tests for the local video after "Stop casting" (S15).
 *
 * @module domains/player/__tests__/cast/stop-casting-resume
 */
import type { BackendHooks } from '@player/cast/types'
import { withCast } from '@player/cast/engine'
import { describe, expect, it, vi } from 'vitest'
import { fakeBackend, fakeControl, fakeEngine, makeController } from './helpers'

const ORIGIN = () => 'https://anidev.app'

/**
 * A TV session whose player resets (paused, position 0) once it is ended.
 * `sync` makes the SDK announce the disconnect from inside `end()`.
 */
const connect = async (isPlaying: boolean, sync = false) => {
  const fake = fakeControl({ position: 321, isPlaying })
  const holder = { hooks: undefined as BackendHooks | undefined }
  fake.control.end = vi.fn(() => {
    fake.current.isPlaying = false
    fake.current.position = 0
    if (sync) holder.hooks?.onDisconnected()
  })
  const google = fakeBackend('google', async (_t, hooks) => {
    holder.hooks = hooks
    hooks.onConnected('Living room')
    return fake.control
  })
  const controller = makeController(google.backend)
  const local = fakeEngine()
  const wrapped = withCast(local.engine, controller, ORIGIN)
  controller.refresh()
  google.state.hooks?.onAvailability('unknown')
  await controller.toggle()
  return { controller, local, wrapped, fake, hooks: holder }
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

  it.each([true, false])(
    'resumes once when the SDK disconnects inside end() (playing=%s)',
    async (playing) => {
      const { controller, local } = await connect(playing, true)
      const ended = vi.fn()
      controller.subscribe((event) => event.type === 'end' && ended())
      await controller.toggle()
      expect(ended).toHaveBeenCalledTimes(1)
      expect(local.engine.seek).toHaveBeenCalledWith(321)
      expect(local.engine.seek).toHaveBeenCalledTimes(1)
      expect(local.engine.play).toHaveBeenCalledTimes(playing ? 1 : 0)
    }
  )

  it.each([true, false])(
    'a TV-side stop resumes at the last observed state (playing=%s)',
    async (playing) => {
      const { local, fake, hooks } = await connect(playing)
      fake.emit('status')
      fake.current.isPlaying = false
      fake.current.position = 0
      hooks.hooks?.onDisconnected()
      expect(local.engine.seek).toHaveBeenCalledWith(321)
      expect(local.engine.play).toHaveBeenCalledTimes(playing ? 1 : 0)
    }
  )
})
