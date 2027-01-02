/**
 * Tests for the cast engine decorator.
 *
 * @module domains/player/__tests__/cast/with-cast
 */
import { withCast } from '@player/cast/engine'
import type { EngineEvent } from '@player/types'
import { describe, expect, it, vi } from 'vitest'
import { fakeBackend, fakeControl, fakeEngine, makeController } from './helpers'

const ORIGIN = () => 'https://anidev.app'

const connect = async () => {
  const fake = fakeControl({ position: 100, isPlaying: true })
  const google = fakeBackend('google', async (_t, hooks) => {
    hooks.onConnected('Living room')
    return fake.control
  })
  const controller = makeController(google.backend)
  const local = fakeEngine()
  const wrapped = withCast(local.engine, controller, ORIGIN)
  controller.refresh()
  google.state.hooks?.onAvailability('unknown')
  const events: EngineEvent[] = []
  wrapped.subscribe((event) => events.push(event))
  await controller.toggle()
  return { fake, controller, local, wrapped, events }
}

describe('withCast', () => {
  it('declares cast support and delegates while nothing is cast', async () => {
    const { engine, emit } = fakeEngine()
    const wrapped = withCast(engine, makeController())
    expect(wrapped.capabilities.cast).toBe(true)
    await wrapped.play()
    wrapped.seek(9)
    expect(engine.play).toHaveBeenCalled()
    expect(engine.seek).toHaveBeenCalledWith(9)
    const seen: EngineEvent[] = []
    wrapped.subscribe((event) => seen.push(event))
    emit({ type: 'timeupdate' })
    expect(seen).toEqual([{ type: 'timeupdate' }])
  })

  it('sends commands to the receiver while casting, not to the local video', async () => {
    const { fake, local, wrapped } = await connect()
    await wrapped.play()
    wrapped.pause()
    wrapped.seek(300)
    wrapped.setVolume(0.5)
    expect(fake.control.pause).toHaveBeenCalled()
    expect(fake.control.seek).toHaveBeenCalledWith(300)
    // The app re-applies its volume on its own: that never moves the TV's.
    expect(fake.control.setVolume).not.toHaveBeenCalled()
    expect(local.engine.play).not.toHaveBeenCalled()
    expect(local.engine.seek).not.toHaveBeenCalled()
  })

  it('reports the receiver state and ignores the local video events', async () => {
    const { fake, local, wrapped, events } = await connect()
    events.length = 0 // the adoption itself reports one status change
    expect(wrapped.getSnapshot()).toMatchObject({
      position: 100,
      duration: 1400,
      status: 'playing',
    })
    local.emit({ type: 'timeupdate' })
    expect(events).toEqual([])
    fake.emit('time')
    fake.emit('status')
    fake.emit('ended')
    expect(events).toEqual([
      { type: 'timeupdate' },
      { type: 'statuschange' },
      { type: 'ended' },
    ])
  })

  it('moves the next episode to the same session and keeps the local video quiet', async () => {
    const { fake, local, wrapped } = await connect()
    await wrapped.load({} as never, {
      startAt: 0,
      signal: new AbortController().signal,
    })
    expect(local.engine.load).toHaveBeenCalled()
    expect(fake.control.load).toHaveBeenCalledWith(
      expect.objectContaining({
        contentUrl: expect.stringContaining('/api/stream/42/1700/abc'),
        startAt: 42,
      })
    )
    expect(local.engine.pause).toHaveBeenCalled()
  })

  it('resumes the local video where the receiver stopped', async () => {
    const { fake, controller, local } = await connect()
    fake.current.position = 640
    await controller.toggle()
    expect(local.engine.seek).toHaveBeenCalledWith(640)
    expect(local.engine.play).toHaveBeenCalled()
  })

  it('leaves the session to the browser for element-driven backends', async () => {
    const remote = fakeBackend('remote')
    const controller = makeController(remote.backend)
    const local = fakeEngine()
    const wrapped = withCast(local.engine, controller, ORIGIN)
    controller.refresh()
    remote.state.hooks?.onAvailability('yes')
    await controller.toggle()
    wrapped.seek(7)
    expect(local.engine.seek).toHaveBeenCalledWith(7)
  })

  it('unbinds but keeps the session when destroyed (the next engine adopts it)', async () => {
    const { fake, controller, local, wrapped } = await connect()
    wrapped.destroy()
    expect(fake.control.end).not.toHaveBeenCalled()
    expect(local.engine.destroy).toHaveBeenCalled()
    expect(controller.control).toBe(fake.control)
  })

  it('keeps the crossfade fade and the binding of the engine that replaced it', async () => {
    const google = fakeBackend('google', async () => fakeControl().control)
    const controller = makeController(google.backend)
    const first = fakeEngine()
    const second = fakeEngine()
    const fade = vi.fn()
    first.engine.fadeTo = fade
    const outgoing = withCast(first.engine, controller, ORIGIN)
    const incoming = withCast(second.engine, controller, ORIGIN)
    expect(outgoing.fadeTo).toBeDefined()
    outgoing.fadeTo?.(0, 500)
    expect(fade).toHaveBeenCalledWith(0, 500)

    // The replacement claims the slot when it loads (a warm one on publish).
    await incoming.load({} as never, {
      startAt: 0,
      signal: new AbortController().signal,
    })
    outgoing.destroy()
    controller.refresh()
    expect(second.engine.castTarget).toHaveBeenCalled()
    expect(google.backend.watch).toHaveBeenCalled()
    incoming.destroy()
  })
})
