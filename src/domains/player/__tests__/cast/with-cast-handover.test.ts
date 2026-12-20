/**
 * Tests for the cast session across engines (S2 pause on start, S3 handover).
 *
 * @module domains/player/__tests__/cast/with-cast-handover
 */
import { withCast } from '@player/cast/engine'
import { describe, expect, it } from 'vitest'
import { fakeBackend, fakeControl, fakeEngine, makeController } from './helpers'

const ORIGIN = () => 'https://anidev.app'

const connect = async () => {
  const fake = fakeControl({ position: 100, isPlaying: true })
  const google = fakeBackend('google', async (_t, hooks) => {
    hooks.onConnected('Living room')
    return fake.control
  })
  const controller = makeController(google.backend)
  const first = fakeEngine()
  const wrapped = withCast(first.engine, controller, ORIGIN)
  controller.refresh()
  google.state.hooks?.onAvailability('unknown')
  await controller.toggle()
  return { fake, controller, first, wrapped }
}

describe('withCast when the session starts (S2)', () => {
  it('pauses the local video and reports the status change', async () => {
    const fake = fakeControl()
    const google = fakeBackend('google', async () => fake.control)
    const controller = makeController(google.backend)
    const local = fakeEngine()
    const wrapped = withCast(local.engine, controller, ORIGIN)
    const seen: string[] = []
    wrapped.subscribe((event) => seen.push(event.type))
    controller.refresh()
    google.state.hooks?.onAvailability('unknown')
    await controller.toggle()
    expect(local.engine.pause).toHaveBeenCalled()
    expect(seen).toContain('statuschange')
  })
})

describe('withCast session handover (S3)', () => {
  it('keeps the session when the engine is destroyed', async () => {
    const { fake, controller, wrapped } = await connect()
    wrapped.destroy()
    expect(fake.control.end).not.toHaveBeenCalled()
    expect(controller.control).toBe(fake.control)
  })

  it('lets the next engine adopt the session and load on the same TV', async () => {
    const { fake, controller, wrapped } = await connect()
    wrapped.destroy()
    const next = fakeEngine()
    const adopter = withCast(next.engine, controller, ORIGIN)
    await adopter.load({} as never, {
      startAt: 0,
      signal: new AbortController().signal,
    })
    expect(fake.control.load).toHaveBeenCalledTimes(1)
    expect(next.engine.pause).toHaveBeenCalled()
    expect(fake.control.end).not.toHaveBeenCalled()
  })

  it('makes a destroyed engine inert once another engine bound', async () => {
    const { fake, controller, first, wrapped } = await connect()
    const next = fakeEngine()
    withCast(next.engine, controller, ORIGIN)
    wrapped.destroy()
    ;(
      first.engine.pause as ReturnType<typeof import('vitest').vi.fn>
    ).mockClear()
    fake.emit('time')
    fake.emit('ended')
    expect(first.engine.pause).not.toHaveBeenCalled()
    expect(first.engine.seek).not.toHaveBeenCalled()
    expect(fake.control.end).not.toHaveBeenCalled()
    expect(controller.control).toBe(fake.control)
  })

  it('still ends the session on an explicit stop', async () => {
    const { fake, controller, wrapped } = await connect()
    controller.stop()
    expect(fake.control.end).toHaveBeenCalled()
    expect(controller.control).toBeUndefined()
    wrapped.destroy()
  })
})
