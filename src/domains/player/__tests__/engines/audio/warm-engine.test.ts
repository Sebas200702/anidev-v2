/**
 * A warm music engine must not take over the session or the controls.
 *
 * @module domains/player/__tests__/engines/audio/warm-engine
 */
import {
  isActiveMusicControls,
  musicSessionStore,
} from '@player/engines/audio/session'
import type { MusicItem } from '@player/types'
import {
  createMusicRig,
  musicItem,
} from '@player/__tests__/helpers/music-engine'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const next: MusicItem = {
  ...musicItem,
  uid: 'u2',
  resourceId: 'music:8',
  payload: { musicId: 8, mode: 'audio' },
}

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: false, status: 503 }))
  )
})

describe('warm music engine', () => {
  it('keeps the audible track session and controls while it loads', async () => {
    const audible = createMusicRig()
    await audible.loadItem(musicItem)
    const warm = createMusicRig()
    warm.engine.hold()
    await warm.loadItem(next)
    expect(musicSessionStore.getState().musicId).toBe(7)
    expect(isActiveMusicControls(audible.engine)).toBe(true)
    expect(isActiveMusicControls(warm.engine)).toBe(false)
  })

  it('leaves the audible controls working when a discarded warm engine is destroyed', async () => {
    const audible = createMusicRig()
    await audible.loadItem(musicItem)
    const warm = createMusicRig()
    warm.engine.hold()
    await warm.loadItem(next)
    warm.engine.destroy()
    expect(isActiveMusicControls(audible.engine)).toBe(true)
  })

  it('publishes its session and controls when it becomes the audible one', async () => {
    const audible = createMusicRig()
    await audible.loadItem(musicItem)
    const warm = createMusicRig()
    warm.engine.hold()
    await warm.loadItem(next)
    warm.engine.publish()
    expect(musicSessionStore.getState().musicId).toBe(8)
    expect(isActiveMusicControls(warm.engine)).toBe(true)
    audible.engine.destroy()
    expect(isActiveMusicControls(warm.engine)).toBe(true)
  })

  it('does not let a warm video failure change the audible session', async () => {
    const audible = createMusicRig()
    await audible.loadItem(musicItem)
    const warm = createMusicRig()
    warm.engine.hold()
    vi.useFakeTimers()
    const pending = warm.engine.load(
      { ...next, payload: { musicId: 8, mode: 'video' } },
      { signal: new AbortController().signal }
    )
    for (const wait of [700, 1900, 0]) {
      warm.video.emit('error')
      await vi.advanceTimersByTimeAsync(wait)
    }
    warm.audio.emit('canplay')
    await pending
    vi.useRealTimers()
    expect(musicSessionStore.getState()).toMatchObject({
      musicId: 7,
      mode: 'audio',
    })
    warm.engine.publish()
    expect(musicSessionStore.getState()).toMatchObject({ musicId: 8 })
  })

  it('still takes over the session on a normal, non-warm load', async () => {
    const rig = createMusicRig()
    await rig.loadItem(next)
    expect(musicSessionStore.getState().musicId).toBe(8)
    expect(isActiveMusicControls(rig.engine)).toBe(true)
  })
})
