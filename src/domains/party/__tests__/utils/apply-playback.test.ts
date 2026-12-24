import { describe, expect, it } from 'vitest'
import type { PartyPlaybackState } from '@party/schemas'
import {
  applyPlaybackCommand,
  switchCurrent,
} from '@party/utils/apply-playback'

const NOW = 2_000_000
const playing: PartyPlaybackState = {
  uid: 'item-1',
  status: 'playing',
  positionAt: { position: 10, wallClock: 1_990_000 },
  rate: 1,
}
const paused: PartyPlaybackState = {
  ...playing,
  status: 'paused',
  positionAt: { position: 42, wallClock: 1_000_000 },
}
const apply = (
  state: PartyPlaybackState | undefined,
  type: string,
  payload?: unknown
) =>
  applyPlaybackCommand(
    state,
    { id: 'c', baseRevision: 0, type, payload } as never,
    NOW
  )

describe('applyPlaybackCommand', () => {
  it('starts from an idle state when nothing is stored', () => {
    expect(apply(undefined, 'pause')).toEqual({
      uid: null,
      status: 'paused',
      positionAt: { position: 0, wallClock: NOW },
      rate: 1,
    })
  })

  it('play resumes from where a paused room stopped, stamped with server time', () => {
    expect(apply(paused, 'play')).toEqual({
      ...paused,
      status: 'playing',
      positionAt: { position: 42, wallClock: NOW },
    })
  })

  it('play can jump to a given position', () => {
    expect(apply(paused, 'play', { position: 5 }).positionAt).toEqual({
      position: 5,
      wallClock: NOW,
    })
  })

  it('pause freezes the position the room had reached while playing', () => {
    const result = apply(playing, 'pause')

    expect(result.status).toBe('paused')
    expect(result.positionAt).toEqual({ position: 20, wallClock: NOW })
  })

  it('seek moves the position and keeps the status', () => {
    const result = apply(playing, 'seek', { position: 300 })

    expect(result.status).toBe('playing')
    expect(result.positionAt).toEqual({ position: 300, wallClock: NOW })
  })

  it('rate re-anchors at the current position so past time keeps its old speed', () => {
    const result = apply(playing, 'rate', { rate: 2 })

    expect(result.rate).toBe(2)
    expect(result.positionAt).toEqual({ position: 20, wallClock: NOW })
  })

  it('setCurrent switches item, rewinds and plays it', () => {
    const result = apply(playing, 'setCurrent', { uid: 'item-2' })

    expect(result).toEqual({
      uid: 'item-2',
      status: 'playing',
      positionAt: { position: 0, wallClock: NOW },
      rate: 1,
    })
  })

  it('setCurrent with null empties the room player', () => {
    const result = apply(playing, 'setCurrent', { uid: null })

    expect(result.uid).toBeNull()
    expect(result.status).toBe('idle')
  })

  it('does not mutate the previous state', () => {
    const copy = structuredClone(playing)
    apply(playing, 'seek', { position: 1 })
    expect(playing).toEqual(copy)
  })
})

describe('version of the room', () => {
  const version = { key: 'sub:en', seconds: 1400 }
  const on = {
    uid: 'a',
    status: 'playing',
    positionAt: { position: 0, wallClock: 0 },
    rate: 1,
    version,
  }

  it('stays through pauses and jumps', () => {
    expect(
      applyPlaybackCommand(on, { type: 'pause' } as never, 1).version
    ).toBe(version)
    expect(switchCurrent(on, 'a', 1).version).toBe(version)
  })

  it('goes away with the item', () => {
    expect(switchCurrent(on, 'b', 1).version).toBeUndefined()
    expect(
      applyPlaybackCommand(
        on,
        { type: 'setCurrent', payload: { uid: 'b' } } as never,
        1
      ).version
    ).toBeUndefined()
  })
})
