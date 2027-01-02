/**
 * Tests for switching source or quality while casting (S4).
 *
 * @module domains/player/__tests__/cast/with-cast-switch
 */
import { withCast } from '@player/cast/engine'
import type { CastTarget, EngineEvent } from '@player/types'
import { describe, expect, it } from 'vitest'
import {
  fakeBackend,
  fakeControl,
  fakeEngine,
  makeController,
  targetOf,
} from './helpers'

const ORIGIN = () => 'https://anidev.app'
const SUB = '/api/stream/1/sub/master'
const DUB = '/api/stream/1/dub/master'

const connect = async () => {
  const fake = fakeControl({ position: 100, isPlaying: true })
  const google = fakeBackend('google', async (_t, hooks) => {
    hooks.onConnected('Living room')
    return fake.control
  })
  const controller = makeController(google.backend)
  const local = fakeEngine()
  const state = { target: targetOf({ url: SUB, position: 5 }) as CastTarget }
  local.engine.castTarget = () => state.target
  const wrapped = withCast(local.engine, controller, ORIGIN)
  controller.refresh()
  google.state.hooks?.onAvailability('unknown')
  await controller.toggle()
  return { fake, controller, local, state, wrapped }
}

const finish = (emit: (event: EngineEvent) => void) =>
  emit({ type: 'switching', isSwitching: false })

describe('withCast source and quality switches (S4)', () => {
  it('loads the dub on the same session at the TV position', async () => {
    const { fake, controller, local, state } = await connect()
    fake.current.position = 321
    state.target = targetOf({
      url: DUB,
      textTracks: [{ url: '/subs/en.vtt', language: 'en', label: 'EN' }],
      activeTextLanguage: 'en',
    })
    local.emit({ type: 'switching', isSwitching: true })
    expect(fake.control.load).not.toHaveBeenCalled()
    finish(local.emit)
    await Promise.resolve()
    expect(fake.control.load).toHaveBeenCalledTimes(1)
    expect(fake.control.load).toHaveBeenCalledWith(
      expect.objectContaining({
        contentUrl: expect.stringContaining(DUB),
        startAt: 321,
      })
    )
    expect(fake.control.end).not.toHaveBeenCalled()
    expect(controller.control).toBe(fake.control)
  })

  it('does not reload when the url did not change (hls level pick)', async () => {
    const { fake, local } = await connect()
    local.emit({ type: 'switching', isSwitching: true })
    finish(local.emit)
    await Promise.resolve()
    expect(fake.control.load).not.toHaveBeenCalled()
  })

  it('loads the picked quality again at the TV position', async () => {
    const { fake, controller, local, state } = await connect()
    controller.stop()
    let pick: () => void = () => undefined
    const watchQuality = (listener: () => void) => {
      pick = listener
      return () => undefined
    }
    state.target = targetOf({ url: SUB, watchQuality })
    await controller.toggle()
    fake.current.position = 250
    pick()
    await Promise.resolve()
    expect(fake.control.load).not.toHaveBeenCalled()
    state.target = targetOf({ url: `${SUB}?height=720`, watchQuality })
    pick()
    await Promise.resolve()
    expect(fake.control.load).toHaveBeenCalledWith(
      expect.objectContaining({
        contentUrl: expect.stringContaining('height=720'),
        startAt: 250,
      })
    )
    expect(local.engine.pause).toHaveBeenCalled()
  })

  it('keeps the local behaviour while nothing is cast', () => {
    const local = fakeEngine()
    const wrapped = withCast(local.engine, makeController(), ORIGIN)
    const seen: EngineEvent[] = []
    wrapped.subscribe((event) => seen.push(event))
    finish(local.emit)
    expect(seen).toEqual([{ type: 'switching', isSwitching: false }])
  })

  it('does not reload from a destroyed engine', async () => {
    const { fake, local, state, wrapped } = await connect()
    wrapped.destroy()
    state.target = targetOf({ url: DUB })
    finish(local.emit)
    await Promise.resolve()
    expect(fake.control.load).not.toHaveBeenCalled()
  })
})
