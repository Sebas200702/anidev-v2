/**
 * Validation of the queue, mini player, language, controls and skip
 * preferences.
 *
 * @module domains/player/services/persistence/extra-prefs
 */
import { DEFAULT_PREFS } from '@player/constants'
import { DEFAULT_CONTROLS, DEFAULT_KEYS } from '@player/default-extras'
import type {
  ControlsPrefs,
  LanguagePrefs,
  MiniUsePrefs,
  PlayerPrefs,
  QualityPref,
  QueuePrefs,
  SkipSegmentsPref,
} from '@player/types'

type Raw = Record<string, unknown>

const MINI_KINDS = ['episode', 'music', 'manga'] as const
const TAG = /^[a-z]{2,3}(-[A-Za-z0-9]{2,4})?$|^auto$/

const bool = (value: unknown, fallback: boolean) =>
  typeof value === 'boolean' ? value : fallback
const tag = (value: unknown, fallback: string) =>
  typeof value === 'string' && TAG.test(value) ? value : fallback

export const sanitizeMiniUse = (raw: Raw): MiniUsePrefs => {
  const { isEnabled, kinds } = DEFAULT_PREFS.mini
  const stored = raw.kinds
  return {
    isEnabled: bool(raw.isEnabled, isEnabled),
    kinds: Array.isArray(stored)
      ? MINI_KINDS.filter((kind) => stored.includes(kind))
      : kinds,
    onLeave: raw.onLeave === 'sound' ? 'sound' : 'stop',
  }
}

export const sanitizeQueuePrefs = (raw: Raw): QueuePrefs => ({
  isCombined: bool(raw.isCombined, DEFAULT_PREFS.queue.isCombined),
  addAs: raw.addAs === 'next' ? 'next' : 'last',
  isKept: bool(raw.isKept, DEFAULT_PREFS.queue.isKept),
})

export const sanitizeLanguagePrefs = (raw: Raw): LanguagePrefs => ({
  preferred: tag(raw.preferred, DEFAULT_PREFS.language.preferred),
  fallback: tag(raw.fallback, DEFAULT_PREFS.language.fallback),
  audio: raw.audio === 'dub' ? 'dub' : 'sub',
})

const num = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && value >= min && value <= max ? value : fallback

export const sanitizeControls = (raw: Raw): ControlsPrefs => {
  const keys = (raw.keys ?? {}) as Raw
  const { startVolume } = raw
  return {
    rate: num(raw.rate, 0.25, 2, DEFAULT_CONTROLS.rate),
    jumpSeconds: num(raw.jumpSeconds, 1, 60, DEFAULT_CONTROLS.jumpSeconds),
    hideAfterSeconds: num(raw.hideAfterSeconds, 0, 30, 3),
    startVolume:
      typeof startVolume === 'number' ? num(startVolume, 0, 1, 1) : 'last',
    pauseOnHidden: bool(raw.pauseOnHidden, false),
    hasShortcuts: bool(raw.hasShortcuts, true),
    keys: Object.fromEntries(
      Object.keys(DEFAULT_KEYS).flatMap((action) =>
        typeof keys[action] === 'string' ? [[action, keys[action]]] : []
      )
    ),
  }
}

const SKIPS = ['never', 'button', 'auto'] as const
const QUALITY_MODES = ['auto', 'max', 'fixed'] as const

const skip = (value: unknown, fallback: SkipSegmentsPref) =>
  SKIPS.find((item) => item === value) ?? fallback

/** Endings and recaps had no choice of their own: they follow the openings. */
export const sanitizeSkips = (
  raw: Raw
): Pick<
  PlayerPrefs['video'],
  'skipSegments' | 'skipEndings' | 'skipRecaps'
> => {
  const skipSegments = skip(raw.skipSegments, DEFAULT_PREFS.video.skipSegments)
  return {
    skipSegments,
    skipEndings: skip(raw.skipEndings, skipSegments),
    skipRecaps: skip(raw.skipRecaps, skipSegments),
  }
}

export const sanitizeQuality = (raw: Raw): QualityPref => {
  const { quality } = DEFAULT_PREFS.video
  return {
    mode: QUALITY_MODES.find((mode) => mode === raw.mode) ?? quality.mode,
    height: num(raw.height, 1, 8640, quality.height),
  }
}

export const sanitizeMobileQuality = (value: unknown): QualityPref | 'same' =>
  typeof value === 'object' && value !== null
    ? sanitizeQuality(value as Raw)
    : 'same'
