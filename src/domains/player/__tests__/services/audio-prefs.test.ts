import { DEFAULT_PREFS, PREFS_STORAGE_KEY } from '@player/constants'
import { DEFAULT_AUDIO } from '@player/default-extras'
import { PRESET_BANDS } from '@player/engines/audio-chain/bands'
import { sanitizeAudio } from '@player/services/persistence/audio-prefs'
import {
  migrateLegacyNormalize,
  readPrefs,
  sanitizePrefs,
} from '@player/services/persistence'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const MUSIC = 'anidev:player:music-prefs'

describe('sanitizeAudio', () => {
  it('uses the defaults for anything missing or broken', () => {
    expect(sanitizeAudio(undefined)).toEqual(DEFAULT_AUDIO)
    expect(sanitizeAudio('x')).toEqual(DEFAULT_AUDIO)
    expect(
      sanitizeAudio({
        volume: { general: 'loud', music: 151, anime: -1 },
        preamp: 40,
        balance: 101,
        profile: 'jazz',
        normalize: 'yes',
        isMono: 1,
        bands: { f31: 20 },
        custom: { f31: -13 },
      })
    ).toEqual(DEFAULT_AUDIO)
  })

  it('keeps valid values, volumes up to 150', () => {
    const audio = sanitizeAudio({
      volume: { general: 150, music: 0, anime: 80, trailer: 120 },
      normalize: false,
      preamp: -3,
      balance: -40,
      isNightMode: true,
      isDialogueBoost: true,
      isMono: true,
    })
    expect(audio).toMatchObject({
      volume: { general: 150, music: 0, anime: 80, trailer: 120 },
      normalize: false,
      preamp: -3,
      balance: -40,
      isNightMode: true,
      isDialogueBoost: true,
      isMono: true,
    })
  })

  it('shows the bands of a preset whatever was stored, keeping the custom ones', () => {
    const custom = { ...DEFAULT_AUDIO.custom, f1k: 6 }
    const audio = sanitizeAudio({
      profile: 'bass',
      bands: { ...custom, f31: -9 },
      custom,
    })
    expect(audio.profile).toBe('bass')
    expect(audio.bands).toEqual(PRESET_BANDS.bass)
    expect(audio.custom).toEqual(custom)
  })

  it('shows the stored bands of the custom profile', () => {
    const bands = { ...DEFAULT_AUDIO.bands, f2k: 5 }
    const audio = sanitizeAudio({ profile: 'custom', bands, custom: bands })
    expect(audio.bands).toEqual(bands)
    expect(sanitizeAudio({ profile: 'custom', custom: bands }).bands).toEqual(
      bands
    )
  })

  it('takes the old normalizer until the new one is chosen', () => {
    expect(sanitizeAudio({}, false).normalize).toBe(false)
    expect(sanitizeAudio({}, 'maybe').normalize).toBe(true)
    expect(sanitizeAudio({ normalize: true }, false).normalize).toBe(true)
  })

  it('is part of the player preferences', () => {
    expect(sanitizePrefs({ audio: { preamp: 2 } }).audio.preamp).toBe(2)
    expect(sanitizePrefs({}, false).audio.normalize).toBe(false)
  })
})

describe('the old normalizer', () => {
  let data: Map<string, string>
  beforeEach(() => {
    data = new Map()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('is the default when nothing was ever stored', () => {
    expect(readPrefs()).toBe(DEFAULT_PREFS)
    data.set(MUSIC, '[]')
    expect(readPrefs()).toBe(DEFAULT_PREFS)
  })

  it('shows through readPrefs, also with no other player preferences', () => {
    data.set(MUSIC, JSON.stringify({ normalize: false, mode: 'video' }))
    expect(readPrefs().audio.normalize).toBe(false)
  })

  it('moves to the audio preferences and leaves the other music choices', () => {
    data.set(MUSIC, JSON.stringify({ normalize: false, mode: 'video' }))
    migrateLegacyNormalize()
    expect(JSON.parse(data.get(MUSIC) ?? '')).toEqual({ mode: 'video' })
    expect(JSON.parse(data.get(PREFS_STORAGE_KEY) ?? '').audio.normalize).toBe(
      false
    )
    expect(readPrefs().audio.normalize).toBe(false)
  })

  it('does nothing without an old choice', () => {
    migrateLegacyNormalize()
    expect(data.size).toBe(0)
  })
})
