/**
 * Unit tests for the hidden low-quality preview video (E10 fallback).
 *
 * @module domains/player/__tests__/engines/episode
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createVideoPreview } from '@player/engines/episode/previews'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'

const flush = () => vi.advanceTimersByTimeAsync(0)

const setup = () => {
  const video = new FakeVideo()
  const hls = createFakeHls([360, 720, 1080], () => video.ready())
  const preview = createVideoPreview(
    { url: 'https://v/x.m3u8', format: 'hls' },
    {
      createVideo: () => video as unknown as HTMLVideoElement,
      driver: { loadHls: async () => hls.Hls, stallMs: 1000 },
      intervalMs: 100,
    }
  )
  return { video, hls, preview }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('createVideoPreview', () => {
  it('opens nothing until the first request', () => {
    const { hls } = setup()
    expect(hls.instances).toHaveLength(0)
  })

  it('opens once, pins the lowest level and seeks to the requested time', async () => {
    const { video, hls, preview } = setup()
    preview.show(30)
    preview.show(31)
    await flush()
    await flush()
    expect(hls.instances).toHaveLength(1)
    expect(hls.instances[0]?.currentLevel).toBe(0)
    expect(video.muted).toBe(true)
    expect(video.currentTime).toBe(31)
  })

  it('throttles seeks while the viewer scrubs', async () => {
    const { video, preview } = setup()
    preview.show(1)
    await vi.advanceTimersByTimeAsync(200)
    preview.show(10)
    preview.show(20)
    preview.show(30)
    expect(video.currentTime).toBe(10)
    await vi.advanceTimersByTimeAsync(100)
    expect(video.currentTime).toBe(30)
  })

  it('releases the media on dispose and ignores later requests', async () => {
    const { video, hls, preview } = setup()
    preview.show(5)
    await flush()
    await flush()
    preview.dispose()
    expect(hls.instances[0]?.destroy).toHaveBeenCalled()
    video.currentTime = 0
    preview.show(9)
    await flush()
    expect(video.currentTime).toBe(0)
  })

  it('reports a source that cannot open as unavailable', async () => {
    const video = new FakeVideo()
    const hls = createFakeHls([360], (instance) =>
      instance.emit('error', { fatal: true, type: 'network' })
    )
    const onUnavailable = vi.fn()
    const preview = createVideoPreview(
      { url: 'https://v/x.m3u8', format: 'hls' },
      {
        createVideo: () => video as unknown as HTMLVideoElement,
        driver: { loadHls: async () => hls.Hls, stallMs: 1000 },
        onUnavailable,
      }
    )
    preview.show(5)
    await flush()
    await flush()
    expect(onUnavailable).toHaveBeenCalledTimes(1)
  })
})
