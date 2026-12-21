/**
 * Tests for the cast controller: backends, fallback and session lifetime.
 *
 * @module domains/player/__tests__/cast/controller
 */
import { getCastPhase } from '@player/cast/availability'
import { describe, expect, it, vi } from 'vitest'
import { createCastController } from '@player/cast/controller'
import { makeController, fakeBackend, fakeControl, targetOf } from './helpers'

const setup = (...backends: ReturnType<typeof fakeBackend>[]) => {
  const controller = makeController(...backends.map((entry) => entry.backend))
  const target = targetOf()
  controller.bind('episode', () => target)
  controller.refresh()
  return { controller, target }
}
const phase = (controller: ReturnType<typeof makeController>) =>
  getCastPhase(controller.store.getState())

describe('cast controller', () => {
  it('stays hidden until a backend sees a target, and hides again without media', () => {
    const remote = fakeBackend('remote')
    const { controller } = setup(remote)
    expect(phase(controller)).toBe('unavailable')
    remote.state.hooks?.onAvailability('yes')
    expect(phase(controller)).toBe('available')
    controller.bind('episode', () => undefined)
    controller.refresh()
    expect(phase(controller)).toBe('unavailable')
  })

  it('watches again only when the element changes', () => {
    const remote = fakeBackend('remote')
    const controller = makeController(remote.backend)
    const target = targetOf()
    controller.bind('episode', () => target)
    controller.refresh()
    controller.refresh()
    expect(remote.backend.watch).toHaveBeenCalledTimes(1)
    controller.bind('episode', () => targetOf())
    controller.refresh()
    expect(remote.backend.watch).toHaveBeenCalledTimes(2)
  })

  it('casts through Google Cast before Remote Playback, which only gets a blob: URL', async () => {
    const { control } = fakeControl()
    const remote = fakeBackend('remote')
    const google = fakeBackend('google', async () => control)
    const { controller } = setup(remote, google)
    remote.state.hooks?.onAvailability('yes')
    google.state.hooks?.onAvailability('unknown')
    await controller.toggle()
    expect(google.backend.start).toHaveBeenCalled()
    expect(remote.backend.start).not.toHaveBeenCalled()
    expect(controller.control).toBe(control)
  })

  it('falls back to Remote Playback when the Cast SDK cannot start; the browser drives', async () => {
    const remote = fakeBackend('remote')
    const google = fakeBackend('google', async () => {
      throw new Error('Cast SDK unavailable')
    })
    const { controller } = setup(remote, google)
    remote.state.hooks?.onAvailability('yes')
    google.state.hooks?.onAvailability('unknown')
    await controller.toggle()
    expect(remote.backend.start).toHaveBeenCalled()
    expect(controller.control).toBeUndefined()
    expect(controller.store.getState().availability.google).toBe('no')
  })

  it('ends a page-driven session on toggle and reports where it stopped', async () => {
    const fake = fakeControl({ position: 321, isPlaying: true })
    const google = fakeBackend('google', async (_t, hooks) => {
      hooks.onConnected('Living room')
      return fake.control
    })
    const { controller } = setup(google)
    google.state.hooks?.onAvailability('unknown')
    const events: unknown[] = []
    controller.subscribe((event) => events.push(event))
    await controller.toggle()
    expect(phase(controller)).toBe('connected')
    await controller.toggle()
    expect(fake.control.end).toHaveBeenCalled()
    expect(events).toContainEqual({
      type: 'end',
      position: 321,
      wasPlaying: true,
    })
    expect(controller.control).toBeUndefined()
  })

  it('treats the TV ending the session like a toggle', async () => {
    const fake = fakeControl({ position: 50, isPlaying: false })
    const google = fakeBackend('google', async (_t, hooks) => {
      hooks.onConnected()
      return fake.control
    })
    const { controller } = setup(google)
    google.state.hooks?.onAvailability('unknown')
    const listener = vi.fn()
    controller.subscribe(listener)
    await controller.toggle()
    google.state.hooks?.onDisconnected()
    expect(listener).toHaveBeenCalledWith({
      type: 'end',
      position: 50,
      wasPlaying: false,
    })
    expect(controller.control).toBeUndefined()
  })

  it('forwards the receiver changes while a control is active', async () => {
    const fake = fakeControl()
    const google = fakeBackend('google', async () => fake.control)
    const { controller } = setup(google)
    google.state.hooks?.onAvailability('unknown')
    const listener = vi.fn()
    controller.subscribe(listener)
    await controller.toggle()
    fake.emit('time')
    fake.emit('ended')
    expect(listener).toHaveBeenCalledWith({ type: 'time' })
    expect(listener).toHaveBeenCalledWith({ type: 'ended' })
  })

  it('ignores the engine of another kind of media', () => {
    const remote = fakeBackend('remote')
    const controller = createCastController({
      backends: [remote.backend],
      getKind: () => 'music',
    })
    controller.bind('episode', () => targetOf())
    controller.refresh()
    expect(remote.backend.watch).not.toHaveBeenCalled()
  })

  it('does nothing without a castable target', async () => {
    const remote = fakeBackend('remote')
    const controller = makeController(remote.backend)
    await controller.toggle()
    expect(remote.backend.start).not.toHaveBeenCalled()
  })
})
