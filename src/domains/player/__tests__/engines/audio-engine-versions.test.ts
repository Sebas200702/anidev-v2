/**
 * Version and resolution changes of the music engine.
 *
 * @module domains/player/__tests__/engines/audio-engine-versions
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createMusicRig,
  makeReady,
  videoItem,
} from '@player/__tests__/helpers/music-engine'
import { failEveryAttempt } from '@player/__tests__/engines/audio/fail-video'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const row = (version: number, resolution: string) => ({
  version,
  resolution,
  videoUrl: 'v',
})

describe('music engine versions and resolutions', () => {
  it('changes the resolution on the same element and resumes from the same second', async () => {
    const { engine, video, loadItem } = createMusicRig()
    await loadItem(videoItem())
    await engine.play()
    video.currentTime = 30
    const switching = engine.setResolution('1080p')
    expect(video.src).toBe('/media/music/7/video?resolution=1080p')
    makeReady(video)
    await vi.advanceTimersByTimeAsync(0)
    expect(await switching).toBe(true)
    expect(video.currentTime).toBe(30)
    expect(video.play).toHaveBeenCalledTimes(2)
  })

  it('puts the previous source back when the new resolution fails', async () => {
    const { engine, video, loadItem } = createMusicRig()
    await loadItem(videoItem())
    video.currentTime = 20
    const switching = engine.setResolution('4320p')
    await failEveryAttempt(video)
    await vi.advanceTimersByTimeAsync(0)
    makeReady(video)
    expect(await switching).toBe(false)
    expect(video.src).toBe('/media/music/7/video')
    expect(video.currentTime).toBe(20)
  })

  it('changes the version in audio mode', async () => {
    const { engine, audio, loadItem } = createMusicRig()
    await loadItem()
    audio.currentTime = 9
    const switching = engine.setVersion(2)
    expect(audio.src).toBe('/media/music/7/audio?version=2')
    makeReady(audio)
    await switching
    expect(audio.currentTime).toBe(9)
  })

  it('keeps the resolution on a new version only when that version has it', async () => {
    const rows = [row(1, '720p'), row(1, '1080p'), row(2, '720p')]
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ data: { sources: rows } }),
      }))
    )
    const { engine, video, loadItem } = createMusicRig()
    await loadItem(videoItem({ version: 1, resolution: '1080p' }))
    await vi.advanceTimersByTimeAsync(0)

    const first = engine.setVersion(2)
    expect(video.src).toBe('/media/music/7/video?version=2')
    makeReady(video)
    await first

    const second = engine.setResolution('720p')
    makeReady(video)
    await second

    const third = engine.setVersion(2)
    expect(video.src).toBe('/media/music/7/video?version=2&resolution=720p')
    makeReady(video)
    await third
  })
})
