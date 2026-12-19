import { createSourceDriver } from '@player/engines/episode/driver'
import { describe, expect, it, vi } from 'vitest'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('source driver overlapping attaches', () => {
  it('cancels the superseded attach and keeps one error listener', async () => {
    const video = new FakeVideo()
    const hls = createFakeHls()
    const driver = createSourceDriver(video as unknown as HTMLVideoElement, {
      loadHls: async () => hls.Hls,
      stallMs: 1000,
    })
    const options = () => ({
      startAt: 0,
      signal: new AbortController().signal,
      onFatal: vi.fn(),
      onLevel: vi.fn(),
    })
    const first = options()
    const second = options()
    const a = driver.attach({ url: '/a', format: 'hls' }, first)
    await flush()
    const b = driver.attach({ url: '/b', format: 'hls' }, second)
    const aSettled = expect(a).rejects.toMatchObject({ name: 'AbortError' })
    await flush()
    video.ready()
    await aSettled
    await expect(b).resolves.toEqual({ heights: [360, 720, 1080] })
    // The newer attach keeps its source: the cancelled one never destroys it.
    expect(hls.instances[1]?.destroy).not.toHaveBeenCalled()
    video.dispatchEvent(new Event('error'))
    expect(first.onFatal).not.toHaveBeenCalled()
    expect(second.onFatal).toHaveBeenCalledTimes(1)
  })
})
