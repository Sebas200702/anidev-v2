/**
 * Tests for a warm (preloading) engine next to the one that owns the TV.
 *
 * @module domains/player/__tests__/cast/with-cast-warm
 */
import { withCast } from '@player/cast/engine'
import { describe, expect, it, vi } from 'vitest'
import {
  fakeBackend,
  fakeControl,
  makeController,
  warmEngine,
  type Warm,
} from './helpers'

const ORIGIN = () => 'https://anidev.app'
const LOAD = { startAt: 0, signal: new AbortController().signal }

const connect = async () => {
  const fake = fakeControl({ position: 100, isPlaying: true })
  const google = fakeBackend('google', async (_t, hooks) => {
    hooks.onConnected('Living room')
    return fake.control
  })
  const controller = makeController(google.backend)
  const active = warmEngine('/media/music/8/audio')
  const wrappedActive = withCast(active, controller, ORIGIN)
  controller.refresh()
  google.state.hooks?.onAvailability('unknown')
  await controller.toggle()
  return { fake, google, controller, active, wrappedActive }
}

const warmOf = (controller: ReturnType<typeof makeController>, url: string) => {
  const engine = warmEngine(url)
  const wrapped = withCast(engine, controller, ORIGIN) as Warm
  wrapped.hold()
  return { engine, wrapped }
}

describe('withCast warm engine while casting', () => {
  it('makes no TV call while it preloads, and loads on promotion', async () => {
    const { fake, controller } = await connect()
    const { wrapped } = warmOf(controller, '/media/music/9/audio')
    await wrapped.load({} as never, LOAD)
    expect(fake.control.load).not.toHaveBeenCalled()
    wrapped.publish()
    await vi.waitFor(() => expect(fake.control.load).toHaveBeenCalledTimes(1))
    expect(
      vi.mocked(fake.control.load).mock.calls[0]?.[0].contentUrl
    ).toContain('/media/music/9/audio')
  })

  it('forwards hold and publish to the wrapped engine', async () => {
    const { controller } = await connect()
    const { engine, wrapped } = warmOf(controller, '/media/music/9/audio')
    wrapped.publish()
    expect(engine.hold).toHaveBeenCalled()
    expect(engine.publish).toHaveBeenCalled()
  })

  it('resumes only the active engine when the session ends', async () => {
    const { controller, active } = await connect()
    const { engine } = warmOf(controller, '/media/music/9/audio')
    controller.stop()
    expect(engine.play).not.toHaveBeenCalled()
    expect(engine.seek).not.toHaveBeenCalled()
    expect(active.seek).toHaveBeenCalledWith(100)
    expect(active.play).toHaveBeenCalled()
  })

  it('does not pause or follow on session start while held', async () => {
    const fake = fakeControl()
    const google = fakeBackend('google', async () => fake.control)
    const controller = makeController(google.backend)
    const active = warmEngine('/media/music/8/audio')
    withCast(active, controller, ORIGIN)
    const { engine } = warmOf(controller, '/media/music/9/audio')
    controller.refresh()
    google.state.hooks?.onAvailability('unknown')
    await controller.toggle()
    expect(active.pause).toHaveBeenCalled()
    expect(engine.pause).not.toHaveBeenCalled()
  })
})
