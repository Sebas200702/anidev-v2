/**
 * Choosing Video before the sources answer, and warming the next item.
 *
 * @module domains/player/__tests__/engines/audio/mode-switch-sources
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { musicSessionStore } from '@player/engines/audio/session'
import { createPreloader } from '@player/engines/audio/preloader'
import { createMusicRig } from '@player/__tests__/helpers/music-engine'
import { FakeAudio } from '@player/__tests__/helpers/audio'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('video choice before the sources answer', () => {
  it('answers no-video as soon as the sources show none', async () => {
    let answer: (value: unknown) => void = () => {}
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise((resolve) => {
            answer = resolve
          })
      )
    )
    const { engine, audio, loadItem } = createMusicRig()
    await loadItem()
    await engine.play()
    const switching = engine.setMode('video')
    answer({
      ok: true,
      json: async () => ({
        data: { sources: [{ version: 1, audioUrl: '/a' }] },
      }),
    })
    await vi.advanceTimersByTimeAsync(10)
    expect(await switching).toBe(false)
    expect(musicSessionStore.getState()).toMatchObject({
      notice: 'no-video',
      isSwitching: false,
      hasVideo: false,
    })
    expect(audio.paused).toBe(false)
  })
})

describe('preloader', () => {
  it('warms the file of the current mode', () => {
    const element = new FakeAudio()
    const preloader = createPreloader(() => element as never)
    preloader.load(
      {
        uid: 'u2',
        kind: 'music',
        resourceId: 'music:8',
        title: 'x',
        transition: { crossfadeSeconds: 0, autoAdvance: true },
        payload: { musicId: 8, mode: 'audio' },
      },
      'video'
    )
    expect(element.src).toBe('/media/music/8/video')
  })
})
