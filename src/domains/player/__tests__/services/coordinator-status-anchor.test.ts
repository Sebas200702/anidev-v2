/**
 * The position anchor is refreshed when playback starts or pauses.
 *
 * @module domains/player/__tests__/services/coordinator-status-anchor
 */
import { createContext } from '@player/services/coordinator/context'
import { createEngineRegistry } from '@player/services/engine-registry'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaEngine } from '@player/types'
import { beforeEach, describe, expect, it } from 'vitest'
import { FakeEngine } from '@player/__tests__/helpers/engine'

let clock = 0
const setup = () => {
  const ctx = createContext({
    registry: createEngineRegistry({}),
    getSurface: () => null,
    now: () => clock,
  })
  const engine = new FakeEngine()
  engine.seek(42)
  ctx.engine = engine as unknown as MediaEngine
  return ctx
}

beforeEach(() => {
  clock = 100_000
  playerStore.setState(createInitialState(), true)
  playerStore.setState((state) => ({
    playback: {
      ...state.playback,
      status: 'paused',
      positionAt: { position: 10, wallClock: 1000 },
    },
  }))
})

describe('setStatus re-anchors the position', () => {
  it('on playing, so a long pause is not extrapolated', () => {
    const ctx = setup()
    ctx.setStatus('playing')
    expect(playerStore.getState().playback.positionAt).toEqual({
      position: 42,
      wallClock: 100_000,
    })
  })

  it('on paused, so the frozen position is the real one', () => {
    const ctx = setup()
    ctx.setStatus('playing')
    clock = 100_300
    ctx.setStatus('paused')
    expect(playerStore.getState().playback.positionAt.wallClock).toBe(100_300)
  })

  it('leaves the anchor alone for other statuses', () => {
    const ctx = setup()
    ctx.setStatus('loading')
    expect(playerStore.getState().playback.positionAt.position).toBe(10)
  })
})
