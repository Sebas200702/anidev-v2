/**
 * Validation of the audio preferences, and the move of the old normalizer.
 *
 * @module domains/player/services/persistence/audio-prefs
 */
import {
  PRESET_BANDS,
  BAND_KEYS,
  EQ_RANGE_DB,
} from '@player/engines/audio-chain/bands'
import { MAX_VOLUME_PERCENT } from '@player/engines/audio-chain/gain'
import { DEFAULT_AUDIO } from '@player/default-extras'
import type { AudioPrefs, BandGains, EqProfile } from '@player/types'

type Raw = Record<string, unknown>

const PROFILES: readonly EqProfile[] = [
  ...(Object.keys(PRESET_BANDS) as EqProfile[]),
  'custom',
]

const asRecord = (value: unknown): Raw =>
  typeof value === 'object' && value !== null ? (value as Raw) : {}

const num = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && value >= min && value <= max ? value : fallback

const bool = (value: unknown, fallback: boolean) =>
  typeof value === 'boolean' ? value : fallback

const sanitizeBands = (raw: unknown, fallback: BandGains): BandGains => {
  const stored = asRecord(raw)
  return Object.fromEntries(
    BAND_KEYS.map((key) => [
      key,
      num(stored[key], -EQ_RANGE_DB, EQ_RANGE_DB, fallback[key]),
    ])
  ) as BandGains
}

/**
 * Builds valid {@link AudioPrefs}. `legacyNormalize` is what "Same volume for
 * every song" had stored, used until the global normalizer is chosen.
 */
export const sanitizeAudio = (
  input: unknown,
  legacyNormalize?: unknown
): AudioPrefs => {
  const raw = asRecord(input)
  const volume = asRecord(raw.volume)
  const defaults = DEFAULT_AUDIO
  const profile =
    PROFILES.find((item) => item === raw.profile) ?? defaults.profile
  const custom = sanitizeBands(raw.custom, defaults.custom)
  return {
    volume: {
      general: num(
        volume.general,
        0,
        MAX_VOLUME_PERCENT,
        defaults.volume.general
      ),
      music: num(volume.music, 0, MAX_VOLUME_PERCENT, defaults.volume.music),
      anime: num(volume.anime, 0, MAX_VOLUME_PERCENT, defaults.volume.anime),
      trailer: num(
        volume.trailer,
        0,
        MAX_VOLUME_PERCENT,
        defaults.volume.trailer
      ),
    },
    normalize: bool(raw.normalize, bool(legacyNormalize, defaults.normalize)),
    profile,
    preamp: num(raw.preamp, -EQ_RANGE_DB, EQ_RANGE_DB, defaults.preamp),
    // A preset always means its own bands, whatever else was stored.
    bands:
      profile === 'custom'
        ? sanitizeBands(raw.bands, custom)
        : { ...PRESET_BANDS[profile] },
    custom,
    isNightMode: bool(raw.isNightMode, defaults.isNightMode),
    isDialogueBoost: bool(raw.isDialogueBoost, defaults.isDialogueBoost),
    balance: num(raw.balance, -100, 100, defaults.balance),
    isMono: bool(raw.isMono, defaults.isMono),
  }
}
