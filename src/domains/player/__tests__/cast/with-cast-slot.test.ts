/**
 * Tests for the controller's source slot with a warm engine, and a destroyed
 * engine that was still loading.
 *
 * @module domains/player/__tests__/cast/with-cast-slot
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

const warmOf = (controller: ReturnType<typeof makeController>, url: string) => {
  const engine = warmEngine(url)
  const wrapped = withCast(engine, controller, ORIGIN) as Warm
  wrapped.hold()
  return { engine, wrapped }
}

const connect = async () => {
  const fake = fakeControl({ position: 100, isPlaying: true })
  const google = fakeBackend('google', async (_t, hooks) => {
    hooks.onConnected('Living room')
    return fake.control
  })
  const controller = makeController(google.backend)
  withCast(warmEngine('/media/music/8/audio'), controller, ORIGIN)
  controller.refresh()
  google.state.hooks?.onAvailability('unknown')
  await controller.toggle()
  return { fake, controller }
}

describe('cast source slot with a warm engine', () => {
  const start = async () => {
    const fake = fakeControl()
    const google = fakeBackend('google', async () => fake.control)
    const controller = makeController(google.backend)
    const wrappedActive = withCast(
      warmEngine('/media/music/8/audio'),
      controller,
      ORIGIN
    )
    controller.refresh()
    google.state.hooks?.onAvailability('unknown')
    return { google, controller, wrappedActive }
  }
  const startedUrl = (google: Awaited<ReturnType<typeof start>>['google']) =>
    vi.mocked(google.backend.start).mock.calls[0]?.[0].url

  it('keeps the slot of the active engine when a warm one binds', async () => {
    const { google, controller } = await start()
    warmOf(controller, '/media/music/9/audio')
    await controller.toggle()
    expect(startedUrl(google)).toBe('/media/music/8/audio')
  })

  it('keeps the slot when the warm engine is destroyed', async () => {
    const { google, controller } = await start()
    const { wrapped } = warmOf(controller, '/media/music/9/audio')
    wrapped.destroy()
    await controller.toggle()
    expect(google.backend.start).toHaveBeenCalledTimes(1)
    expect(startedUrl(google)).toBe('/media/music/8/audio')
  })

  it('moves the slot to the engine that was promoted', async () => {
    const { google, controller } = await start()
    const { wrapped } = warmOf(controller, '/media/music/9/audio')
    wrapped.publish()
    await controller.toggle()
    expect(startedUrl(google)).toBe('/media/music/9/audio')
  })
})

describe('withCast.load on a destroyed engine', () => {
  it('does not load the TV once destroyed while it loaded', async () => {
    const { fake, controller } = await connect()
    const engine = warmEngine('/media/music/9/audio')
    let finish: () => void = () => undefined
    vi.mocked(engine.load).mockReturnValue(
      new Promise<void>((resolve) => {
        finish = resolve
      })
    )
    const wrapped = withCast(engine, controller, ORIGIN)
    const loading = wrapped.load({} as never, LOAD)
    wrapped.destroy()
    finish()
    await loading
    expect(fake.control.load).not.toHaveBeenCalled()
  })
})
