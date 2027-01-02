import { createSourceDriver } from '@player/engines/episode/driver'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFakePage } from '@player/__tests__/helpers/page-lifecycle'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'

const setup = (levels?: number[]) => {
  const video = new FakeVideo()
  const hls = createFakeHls(levels)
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
  return { video, hls, driver, options }
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

afterEach(() => vi.useRealTimers())

describe('source driver', () => {
  it('loads an HLS source and reports the manifest heights', async () => {
    const { video, hls, driver, options } = setup()
    const pending = driver.attach(
      { url: '/stream', format: 'hls' },
      { ...options(), startAt: 42 }
    )
    await flush()
    video.ready()
    expect(await pending).toEqual({ heights: [360, 720, 1080] })
    expect(hls.instances[0]?.config).toMatchObject({
      startPosition: 42,
      maxBufferLength: 30,
      maxMaxBufferLength: 90,
    })
    // A slow connection needs more than the first-byte budget per segment.
    expect(hls.instances[0]?.config).toHaveProperty(
      'fragLoadPolicy.default.maxLoadTimeMs',
      120_000
    )
    // A larger hole hangs a start close to the end of a segment.
    expect(hls.instances[0]?.config).not.toHaveProperty('maxBufferHole')
    expect(hls.instances[0]?.url).toBe('/stream')
  })

  it('pins a level by height and returns to auto', async () => {
    const { video, hls, driver, options } = setup()
    const pending = driver.attach({ url: '/s', format: 'hls' }, options())
    await flush()
    video.ready()
    await pending
    driver.setLevel(720)
    expect(hls.instances[0]?.currentLevel).toBe(1)
    driver.setLevel('auto')
    expect(hls.instances[0]?.currentLevel).toBe(-1)
  })

  it('rejects on a fatal error before the first frame', async () => {
    const { hls, driver, options } = setup()
    const pending = driver.attach({ url: '/s', format: 'hls' }, options())
    await flush()
    hls.instances[0]?.emit('error', { fatal: true, type: 'network' })
    await expect(pending).rejects.toThrow('media-error')
  })

  it('reports a fatal error after the source was ready, recovering media errors once', async () => {
    const { video, hls, driver, options } = setup()
    const opts = options()
    const pending = driver.attach({ url: '/s', format: 'hls' }, opts)
    await flush()
    video.ready()
    await pending
    const instance = hls.instances[0]
    instance?.emit('error', { fatal: true, type: 'media' })
    expect(instance?.recoverMediaError).toHaveBeenCalledTimes(1)
    expect(opts.onFatal).not.toHaveBeenCalled()
    instance?.emit('error', { fatal: true, type: 'media' })
    expect(opts.onFatal).toHaveBeenCalledTimes(1)
  })

  it('recovers mid-playback fatal network errors twice before failing over', async () => {
    const { video, hls, driver, options } = setup()
    const opts = options()
    const pending = driver.attach({ url: '/s', format: 'hls' }, opts)
    await flush()
    video.ready()
    await pending
    const instance = hls.instances[0]
    instance?.emit('error', { fatal: true, type: 'network' })
    instance?.emit('error', { fatal: true, type: 'network' })
    expect(instance?.startLoad).toHaveBeenCalledTimes(2)
    expect(opts.onFatal).not.toHaveBeenCalled()
    instance?.emit('error', { fatal: true, type: 'network' })
    expect(opts.onFatal).toHaveBeenCalledTimes(1)
  })

  it('plays a direct file natively and seeks once metadata is known', async () => {
    const { video, driver, options } = setup()
    const pending = driver.attach(
      { url: '/video.mp4', format: 'mp4' },
      { ...options(), startAt: 30 }
    )
    video.ready()
    expect(await pending).toEqual({ heights: [] })
    expect(video.src).toBe('/video.mp4')
    expect(video.currentTime).toBe(30)
  })

  it('seeks again once playable when the early seek was ignored', async () => {
    const { video, driver, options } = setup()
    const pending = driver.attach(
      { url: '/video.mp4', format: 'mp4' },
      { ...options(), startAt: 30 }
    )
    // Servers without ranges can clamp the seek made on loadedmetadata.
    video.addEventListener('loadedmetadata', () => {
      video.currentTime = 0
    })
    video.ready()
    await pending
    expect(video.currentTime).toBe(30)
  })

  it('treats a startup stall as a failure', async () => {
    vi.useFakeTimers()
    const { driver, options } = setup()
    const pending = driver.attach({ url: '/s.mp4', format: 'mp4' }, options())
    const assertion = expect(pending).rejects.toThrow('startup-stall')
    await vi.advanceTimersByTimeAsync(1000)
    await assertion
  })

  it('does not fail a source over while the tab is hidden, and reloads it on return', async () => {
    vi.useFakeTimers()
    const page = createFakePage('visible')
    const video = new FakeVideo()
    const hls = createFakeHls()
    const driver = createSourceDriver(video as unknown as HTMLVideoElement, {
      loadHls: async () => hls.Hls,
      stallMs: 1000,
      lifecycle: page.env,
    })
    const pending = driver.attach(
      { url: '/s.m3u8', format: 'hls' },
      {
        startAt: 5,
        signal: new AbortController().signal,
        onFatal: vi.fn(),
        onLevel: vi.fn(),
      }
    )
    await vi.advanceTimersByTimeAsync(0)
    page.hide()
    await vi.advanceTimersByTimeAsync(60_000)
    const instance = hls.instances[0]
    expect(instance?.startLoad).not.toHaveBeenCalled()
    page.show()
    expect(instance?.startLoad).toHaveBeenCalledWith(5)
    expect(instance?.url).toBe('/s.m3u8')
    video.ready()
    expect(await pending).toEqual({ heights: [360, 720, 1080] })
  })

  it('reloads a native source on return instead of failing over', async () => {
    vi.useFakeTimers()
    const page = createFakePage('hidden')
    const video = new FakeVideo()
    const driver = createSourceDriver(video as unknown as HTMLVideoElement, {
      stallMs: 1000,
      lifecycle: page.env,
    })
    const pending = driver.attach(
      { url: '/s.mp4', format: 'mp4' },
      {
        startAt: 0,
        signal: new AbortController().signal,
        onFatal: vi.fn(),
        onLevel: vi.fn(),
      }
    )
    await vi.advanceTimersByTimeAsync(60_000)
    expect(video.load).toHaveBeenCalledTimes(1)
    page.show()
    expect(video.load).toHaveBeenCalledTimes(2)
    video.ready()
    await pending
  })
})
