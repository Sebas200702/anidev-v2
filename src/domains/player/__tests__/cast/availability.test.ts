/**
 * Tests for the cast availability state machine.
 *
 * @module domains/player/__tests__/cast/availability
 */
import {
  castLabel,
  getCastPhase,
  INITIAL_CAST_STATE,
  isCasting,
  pickBackend,
  reduceCast,
} from '@player/cast/availability'
import type { CastEvent, CastState } from '@player/cast/types'
import { describe, expect, it } from 'vitest'

const run = (...events: CastEvent[]): CastState =>
  events.reduce(reduceCast, INITIAL_CAST_STATE)

const see = (
  backend: 'remote' | 'airplay' | 'google',
  value: 'yes' | 'no' | 'unknown'
): CastEvent => ({ type: 'availability', backend, value })

describe('cast availability', () => {
  it('starts unavailable: nothing to cast to', () => {
    expect(getCastPhase(INITIAL_CAST_STATE)).toBe('unavailable')
    expect(pickBackend(INITIAL_CAST_STATE)).toBeUndefined()
  })

  it('becomes available when a backend sees a target', () => {
    const state = run(see('remote', 'yes'))
    expect(getCastPhase(state)).toBe('available')
    expect(pickBackend(state)).toBe('remote')
  })

  it('keeps the button for an unknown Google Cast but not for a known none', () => {
    const unknown = run(see('google', 'unknown'))
    expect(getCastPhase(unknown)).toBe('available')
    expect(getCastPhase(reduceCast(unknown, see('google', 'no')))).toBe(
      'unavailable'
    )
  })

  it('does not treat an unknown browser API as a target', () => {
    expect(getCastPhase(run(see('airplay', 'unknown')))).toBe('unavailable')
  })

  it('prefers Google Cast, then AirPlay, then Remote Playback', () => {
    const two = run(see('remote', 'yes'), see('airplay', 'yes'))
    expect(pickBackend(two)).toBe('airplay')
    // Chromium reports `unknown` until the SDK loads: it still goes first.
    expect(pickBackend(reduceCast(two, see('google', 'unknown')))).toBe(
      'google'
    )
  })

  it('walks connecting, connected and disconnected', () => {
    const connecting = run({ type: 'connecting', backend: 'google' })
    expect(getCastPhase(connecting)).toBe('connecting')
    expect(isCasting(connecting)).toBe(false)
    const connected = reduceCast(connecting, {
      type: 'connected',
      backend: 'google',
      device: 'Living room',
    })
    expect(getCastPhase(connected)).toBe('connected')
    expect(isCasting(connected)).toBe(true)
    expect(castLabel(connected)).toBe('Playing on Living room')
    expect(getCastPhase(reduceCast(connected, { type: 'disconnected' }))).toBe(
      'unavailable'
    )
  })

  it('labels a TV without a name in product language', () => {
    expect(castLabel(run({ type: 'connected', backend: 'remote' }))).toBe(
      'Playing on your TV'
    )
    expect(castLabel(run({ type: 'connecting', backend: 'remote' }))).toBe(
      'Connecting to your TV…'
    )
  })

  it('keeps a live session through a reset, clears availability otherwise', () => {
    const live = run({
      type: 'connected',
      backend: 'google',
      device: 'Living room',
    })
    expect(reduceCast(live, { type: 'reset' }).session).toEqual(live.session)
    const idle = run(see('remote', 'yes'), { type: 'reset' })
    expect(getCastPhase(idle)).toBe('unavailable')
  })
})
