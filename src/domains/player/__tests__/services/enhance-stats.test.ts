import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createStatsMeter, type EnhanceStats } from '@player/services/enhance'

describe('createStatsMeter', () => {
  beforeEach(
    () =>
      void vi.useFakeTimers({
        toFake: ['setInterval', 'clearInterval', 'performance'],
      })
  )
  afterEach(() => void vi.useRealTimers())

  const setup = () => {
    const quality = { totalVideoFrames: 100, droppedVideoFrames: 0 }
    const onStats = vi.fn<(stats: EnhanceStats) => void>()
    const meter = createStatsMeter({
      video: {
        videoWidth: 854,
        videoHeight: 480,
        getVideoPlaybackQuality: () => quality as VideoPlaybackQuality,
      },
      canvas: () => ({ width: 1920, height: 1080 }),
      onStats,
    })
    /** Plays for a while at 25 fps; the enhancer keeps one frame in `every`. */
    const play = (frames: number, every = 1) => {
      for (let i = 0; i < frames; i++) {
        vi.advanceTimersByTime(40)
        quality.totalVideoFrames += 1
        if (i % every === 0) meter.record(i % 10 === 0 ? 30 : 10)
      }
    }
    return { meter, onStats, play, last: () => onStats.mock.lastCall?.[0] }
  }

  it('reads rates, latency, load and sizes live', () => {
    const { meter, play, last } = setup()
    meter.start()
    play(100)
    const stats = last()
    expect(stats?.fps).toBeCloseTo(25, -1)
    expect(stats?.videoFps).toBeCloseTo(25, -1)
    expect(stats?.latencyMs).toBeGreaterThan(10)
    expect(stats?.worstMs).toBe(30)
    expect(stats?.load).toBeCloseTo(30, -1)
    expect(stats).toMatchObject({ source: '854×480', output: '1920×1080' })
  })

  it('shows when the enhancer falls behind the video', () => {
    const { meter, play, last } = setup()
    meter.start()
    play(100, 2)
    expect(last()?.fps).toBeLessThan(15)
    expect(last()?.videoFps).toBeGreaterThan(20)
  })

  it('reports the real load when the video slows down too', () => {
    const { meter, last } = setup()
    meter.start()
    for (let i = 0; i < 20; i++) {
      vi.advanceTimersByTime(130)
      meter.record(130)
    }
    expect(last()?.load).toBeCloseTo(312, 0)
  })

  it('falls to zero while paused and stays quiet once stopped', () => {
    const { meter, play, last, onStats } = setup()
    meter.start()
    play(50)
    vi.advanceTimersByTime(3000)
    expect(last()).toMatchObject({ fps: 0, videoFps: 0, latencyMs: 0 })
    meter.stop()
    onStats.mockClear()
    vi.advanceTimersByTime(3000)
    expect(onStats).not.toHaveBeenCalled()
  })
})
