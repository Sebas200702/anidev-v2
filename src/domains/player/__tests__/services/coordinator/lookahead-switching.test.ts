/**
 * Look-ahead work waits while a music mode switch loads.
 *
 * @module domains/player/__tests__/services/coordinator/lookahead-switching
 */
import {
  maybeCrossfade,
  maybePreload,
} from '@player/services/coordinator/lookahead'
import { describe, expect, it, vi } from 'vitest'

const makeCtx = (
  isSwitching: boolean,
  snapshot: object = { position: 99, duration: 100 }
) => {
  const preload = vi.fn()
  const begin = vi.fn(async () => undefined)
  const prepare = vi.fn(async () => undefined)
  const upcoming = { uid: 'b', kind: 'music' }
  const ctx = {
    engine: { getSnapshot: () => snapshot },
    abort: new AbortController(),
    crossfader: { isBusy: false, begin, prepare },
    registry: { get: async () => ({ preload }) },
    extras: { blocksOverlap: () => false },
    store: {
      getState: () => ({
        queue: {
          playOrder: ['a', 'b'],
          cursor: 0,
          repeat: 'off',
          items: { b: upcoming },
        },
        prefs: { crossfadeSeconds: 3, queue: { autoNext: ['music'] } },
        playback: { status: 'playing', isSwitching },
      }),
    },
  }
  return { ctx: ctx as never, preload, begin, prepare }
}
const item = {
  uid: 'a',
  kind: 'music',
  transition: { autoAdvance: true },
} as never

describe('getting the next song ready early', () => {
  const early = { position: 5, duration: 100, buffered: 30 }

  it('starts as soon as the playing song is well ahead', async () => {
    const { ctx, preload } = makeCtx(false, early)
    maybePreload(ctx, item)
    await Promise.resolve()
    expect(preload).toHaveBeenCalled()
  })

  it('is only for songs: an episode waits for the end', async () => {
    const { ctx, preload } = makeCtx(false, early)
    maybePreload(ctx, { uid: 'a', kind: 'episode' } as never)
    await Promise.resolve()
    expect(preload).not.toHaveBeenCalled()
  })
})

describe('look-ahead during a switch', () => {
  it('does not warm the next item', async () => {
    const { ctx, preload } = makeCtx(true)
    maybePreload(ctx, item)
    await Promise.resolve()
    expect(preload).not.toHaveBeenCalled()
  })

  it('does not warm or start a crossfade', () => {
    const { ctx, begin, prepare } = makeCtx(true)
    maybeCrossfade(ctx, item)
    expect(begin).not.toHaveBeenCalled()
    expect(prepare).not.toHaveBeenCalled()
  })

  it('does both once the switch is over', async () => {
    const { ctx, preload, prepare } = makeCtx(false)
    maybePreload(ctx, item)
    maybeCrossfade(ctx, item)
    await Promise.resolve()
    expect(preload).toHaveBeenCalled()
    expect(prepare).toHaveBeenCalled()
  })
})
