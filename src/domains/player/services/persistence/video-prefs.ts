/**
 * Validation of the video skip and quality preferences.
 *
 * @module domains/player/services/persistence/video-prefs
 */
import { DEFAULT_PREFS } from '@player/constants'
import type { PlayerPrefs, QualityPref, SkipSegmentsPref } from '@player/types'
import { type Raw, num } from './pref-fields'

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

/** Before the choice of the mobile quality had its own page, `same` meant none. */
export const sanitizeMobileQuality = (value: unknown): QualityPref =>
  typeof value === 'object' && value !== null
    ? sanitizeQuality(value as Raw)
    : DEFAULT_PREFS.video.mobileQuality
