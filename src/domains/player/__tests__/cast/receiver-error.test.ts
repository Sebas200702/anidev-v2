/**
 * A receiver playback error surfaces as cast state (S9).
 *
 * @module domains/player/__tests__/cast/receiver-error
 */
import {
  castLabel,
  INITIAL_CAST_STATE,
  isCasting,
  reduceCast,
} from '@player/cast/availability'
import { withCast } from '@player/cast/engine'
import type { CastEvent } from '@player/cast/types'
import { describe, expect, it } from 'vitest'
import { fakeBackend, fakeControl, fakeEngine, makeController } from './helpers'

const run = (...events: CastEvent[]) =>
  events.reduce(reduceCast, INITIAL_CAST_STATE)
const failed = (value: boolean) =>
  run(
    { type: 'connected', backend: 'google', device: 'Living room' },
    { type: 'playback-failed', value }
  )

describe('cast playback error state (S9)', () => {
  it('labels a failed receiver instead of claiming playback', () => {
    expect(castLabel(failed(true))).toBe('The TV could not play this video')
    expect(isCasting(failed(true))).toBe(true)
  })

  it('goes back to playing once the receiver recovers', () => {
    expect(castLabel(failed(false))).toBe('Playing on Living room')
  })

  it('ignores a failure without a session', () => {
    const state = reduceCast(INITIAL_CAST_STATE, {
      type: 'playback-failed',
      value: true,
    })
    expect(state).toBe(INITIAL_CAST_STATE)
  })
})

const connect = async (snapshot: { hasFailed?: boolean } = {}) => {
  const fake = fakeControl(snapshot)
  const google = fakeBackend('google', async (_t, hooks) => {
    hooks.onConnected('Living room')
    return fake.control
  })
  const controller = makeController(google.backend)
  const local = fakeEngine()
  const wrapped = withCast(local.engine, controller, () => 'https://anidev.app')
  controller.refresh()
  google.state.hooks?.onAvailability('unknown')
  await controller.toggle()
  return { controller, fake, wrapped }
}

describe('cast controller receiver errors (S9)', () => {
  it('flags the session when the first load already failed', async () => {
    const { controller } = await connect({ hasFailed: true })
    expect(controller.store.getState().session?.hasError).toBe(true)
  })

  it('flags and clears the session as the receiver fails and recovers', async () => {
    const { controller, fake } = await connect()
    expect(controller.store.getState().session?.hasError).toBeFalsy()
    fake.current.hasFailed = true
    fake.emit('error')
    expect(controller.store.getState().session?.hasError).toBe(true)
    expect(controller.control).toBeDefined()
    fake.current.hasFailed = false
    fake.emit('status')
    expect(controller.store.getState().session?.hasError).toBeFalsy()
  })

  it('reports an error to the player as a status change, never the end', async () => {
    const { fake, wrapped } = await connect()
    const seen: string[] = []
    wrapped.subscribe((event) => seen.push(event.type))
    fake.emit('error')
    expect(seen).toEqual(['statuschange'])
  })
})
