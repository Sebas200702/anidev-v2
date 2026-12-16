import { readLocalProgress } from '@player/engines/episode/progress'
import { createProgressRecorder } from '@player/engines/episode/progress/recorder'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const target = { malId: 7, episodeId: 90, number: 2 }

describe('progress recorder', () => {
  beforeEach(() => {
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  const setup = () => {
    let clock = 0
    const tracker = {
      onTimeUpdate: vi.fn(async () => {}),
      onPause: vi.fn(async () => {}),
      onEnded: vi.fn(async () => {}),
    }
    const sendBeacon = vi.fn(() => true)
    const recorder = createProgressRecorder(target, {
      tracker,
      sendBeacon,
      now: () => clock,
    })
    return {
      recorder,
      tracker,
      sendBeacon,
      tick: (ms: number) => (clock += ms),
    }
  }

  it('mirrors playback into the local fallback at most every 5 s', () => {
    const { recorder, tick } = setup()
    recorder.onTimeUpdate(30, 1440)
    tick(1000)
    recorder.onTimeUpdate(31, 1440)
    expect(readLocalProgress(7, 2)?.seconds).toBe(30)
    tick(5000)
    recorder.onTimeUpdate(36, 1440)
    expect(readLocalProgress(7, 2)?.seconds).toBe(36)
  })

  it('saves right away on pause and records the full length on end', () => {
    const { recorder, tracker } = setup()
    recorder.onPause(120, 1440)
    expect(readLocalProgress(7, 2)?.seconds).toBe(120)
    expect(tracker.onPause).toHaveBeenCalledWith(120, 1440)
    recorder.onEnded(1439, 1440)
    expect(readLocalProgress(7, 2)?.seconds).toBe(1440)
  })

  it('sends a beacon when the page goes away', () => {
    const { recorder, sendBeacon } = setup()
    recorder.flush(300, 1440)
    expect(sendBeacon).toHaveBeenCalledTimes(1)
    expect(readLocalProgress(7, 2)?.seconds).toBe(300)
    recorder.flush(0, 1440)
    expect(sendBeacon).toHaveBeenCalledTimes(1)
  })

  it('skips the account endpoint and beacon for anonymous viewers', () => {
    const tracker = {
      onTimeUpdate: vi.fn(async () => {}),
      onPause: vi.fn(async () => {}),
      onEnded: vi.fn(async () => {}),
    }
    const sendBeacon = vi.fn(() => true)
    const recorder = createProgressRecorder(target, {
      tracker,
      sendBeacon,
      isSignedIn: () => false,
    })
    recorder.onTimeUpdate(30, 1440)
    recorder.onPause(31, 1440)
    recorder.onEnded(1439, 1440)
    recorder.flush(300, 1440)
    expect(tracker.onTimeUpdate).not.toHaveBeenCalled()
    expect(tracker.onPause).not.toHaveBeenCalled()
    expect(tracker.onEnded).not.toHaveBeenCalled()
    expect(sendBeacon).not.toHaveBeenCalled()
    expect(readLocalProgress(7, 2)?.seconds).toBe(300)
  })
})
