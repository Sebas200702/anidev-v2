/**
 * @module domains/player/__tests__/services/persistence-queue-saving
 */
import { DEFAULT_PREFS } from '@player/constants'
import { sanitizePrefs } from '@player/services/persistence/prefs'
import { describe, expect, it } from 'vitest'

describe('queue preferences', () => {
  it('keeps the queue on this device, asks nothing and starts similar by default', () => {
    expect(sanitizePrefs({}).queue).toMatchObject({
      keep: 'device',
      onPlay: 'keep',
      allowRepeats: false,
      waitSeconds: 5,
      stillThereAfter: 3,
      onEnd: 'similar',
    })
  })

  it('falls back field by field when the stored value is not a choice', () => {
    expect(
      sanitizePrefs({
        queue: {
          keep: 'forever',
          onPlay: 1,
          waitSeconds: 99,
          stillThereAfter: 4,
          onEnd: 'x',
        },
      }).queue
    ).toMatchObject({
      keep: 'device',
      onPlay: 'keep',
      waitSeconds: 5,
      stillThereAfter: 3,
      onEnd: 'similar',
    })
  })

  it('accepts every choice of the page', () => {
    expect(
      sanitizePrefs({
        queue: {
          keep: 'account',
          onPlay: 'ask',
          allowRepeats: true,
          waitSeconds: 0,
          stillThereAfter: 0,
          onEnd: 'restart',
        },
      }).queue
    ).toMatchObject({
      keep: 'account',
      onPlay: 'ask',
      allowRepeats: true,
      waitSeconds: 0,
      stillThereAfter: 0,
      onEnd: 'restart',
    })
  })
})

describe('queue end choices', () => {
  it.each(['stop', 'restart', 'next', 'similar', 'exit'])(
    'keeps %s',
    (onEnd) => {
      expect(sanitizePrefs({ queue: { onEnd } }).queue.onEnd).toBe(onEnd)
    }
  )
})

describe('mini player place and size', () => {
  it('sits at the bottom right at 400 px by default', () => {
    expect(DEFAULT_PREFS.mini).toMatchObject({
      place: 'bottom-right',
      width: 400,
    })
  })

  it('keeps a stored place and falls back on an unknown one', () => {
    expect(sanitizePrefs({ mini: { place: 'top-left' } }).mini.place).toBe(
      'top-left'
    )
    expect(sanitizePrefs({ mini: { place: 'corners' } }).mini.place).toBe(
      'bottom-right'
    )
  })
})

describe('controls preferences', () => {
  it('holds for double speed, remembers titles and keeps playing by default', () => {
    expect(sanitizePrefs({}).controls).toMatchObject({
      isHoldFast: true,
      isFullscreenStart: false,
      isRemembered: true,
      onTabChange: 'play',
    })
  })

  it('reads the old switch that paused when the tab changed', () => {
    expect(
      sanitizePrefs({ controls: { pauseOnHidden: true } }).controls.onTabChange
    ).toBe('pause')
    expect(
      sanitizePrefs({ controls: { onTabChange: 'float' } }).controls.onTabChange
    ).toBe('float')
  })
})

describe('data and battery preferences', () => {
  it('uses 720p, high songs, light pages and the battery pause by default', () => {
    const { video, saving } = sanitizePrefs({})
    expect(video.mobileQuality).toEqual({ mode: 'fixed', height: 720 })
    expect(saving).toEqual({
      songs: 'high',
      manga: 'light',
      isEnhancePaused: true,
      isSleepAllowed: false,
    })
  })

  it('replaces the old "same" mobile quality with the default', () => {
    expect(
      sanitizePrefs({ video: { mobileQuality: 'same' } }).video.mobileQuality
    ).toEqual({ mode: 'fixed', height: 720 })
  })
})
