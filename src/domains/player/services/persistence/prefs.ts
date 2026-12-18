/**
 * Validation of stored preferences.
 *
 * @module domains/player/services/persistence/prefs
 * @remarks
 * Stored JSON is untrusted (older versions, manual edits), so every field is
 * checked and falls back to its default instead of failing the whole read.
 */
import {
  DEFAULT_PREFS,
  MAX_CROSSFADE_SECONDS,
  MINI_MAX_WIDTH_PX,
  MINI_MIN_WIDTH_PX,
} from '@player/constants'
import type { PlayerPrefs } from '@player/types'
import { sanitizeSubtitleStyle } from '@player/utils/subtitle-style'
import { sanitizeAudio } from './audio-prefs'
import { sanitizeEnhance } from './enhance-prefs'
import {
  sanitizeControls,
  sanitizeLanguagePrefs,
  sanitizeMiniUse,
  sanitizeMobileQuality,
  sanitizeQuality,
  sanitizeQueuePrefs,
  sanitizeSaving,
  sanitizeSkips,
} from './extra-prefs'

type Raw = Record<string, unknown>

const asRecord = (value: unknown): Raw =>
  typeof value === 'object' && value !== null ? (value as Raw) : {}

const pickNumber = (
  value: unknown,
  fallback: number,
  min: number,
  max: number
): number =>
  typeof value === 'number' && value >= min && value <= max ? value : fallback

const pickBoolean = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback

const pickOneOf = <T extends string>(
  value: unknown,
  options: readonly T[],
  fallback: T
): T => (options.includes(value as T) ? (value as T) : fallback)

/** Builds valid {@link PlayerPrefs} from any parsed JSON value. */
export const sanitizePrefs = (
  input: unknown,
  legacyNormalize?: unknown
): PlayerPrefs => {
  const raw = asRecord(input)
  const video = asRecord(raw.video)
  const quality = asRecord(video.quality)
  const mini = asRecord(raw.mini)
  const subtitles = asRecord(raw.subtitles)
  const defaults = DEFAULT_PREFS
  return {
    volume: pickNumber(raw.volume, defaults.volume, 0, 1),
    isMuted: pickBoolean(raw.isMuted, defaults.isMuted),
    crossfadeSeconds: pickNumber(
      raw.crossfadeSeconds,
      defaults.crossfadeSeconds,
      0,
      MAX_CROSSFADE_SECONDS
    ),
    floatOnScroll: pickBoolean(raw.floatOnScroll, defaults.floatOnScroll),
    video: {
      quality: sanitizeQuality(quality),
      mobileQuality: sanitizeMobileQuality(video.mobileQuality),
      resume: pickOneOf(
        video.resume,
        ['auto', 'start', 'ask'],
        defaults.video.resume
      ),
      ...sanitizeSkips(video),
    },
    subtitles: sanitizeSubtitleStyle(subtitles),
    controls: sanitizeControls(asRecord(raw.controls)),
    queue: sanitizeQueuePrefs(asRecord(raw.queue)),
    language: sanitizeLanguagePrefs(asRecord(raw.language)),
    saving: sanitizeSaving(asRecord(raw.saving)),
    mini: {
      ...sanitizeMiniUse(mini),
      x: pickNumber(mini.x, defaults.mini.x, 0, 100),
      y: pickNumber(mini.y, defaults.mini.y, 0, 100),
      width: pickNumber(
        mini.width,
        defaults.mini.width,
        MINI_MIN_WIDTH_PX,
        MINI_MAX_WIDTH_PX
      ),
      place: pickOneOf(
        mini.place,
        ['bottom-right', 'bottom-left', 'top-right', 'top-left', 'free'],
        defaults.mini.place
      ),
    },
    audio: sanitizeAudio(raw.audio, legacyNormalize),
    enhance: sanitizeEnhance(raw.enhance),
  }
}
