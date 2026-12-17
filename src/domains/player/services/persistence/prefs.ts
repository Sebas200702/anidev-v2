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
import { sanitizeEnhance } from './enhance-prefs'
import {
  sanitizeLanguagePrefs,
  sanitizeMiniUse,
  sanitizeQueuePrefs,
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
export const sanitizePrefs = (input: unknown): PlayerPrefs => {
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
      quality: {
        mode: pickOneOf(
          quality.mode,
          ['auto', 'max', 'fixed'],
          defaults.video.quality.mode
        ),
        height: pickNumber(
          quality.height,
          defaults.video.quality.height,
          1,
          8640
        ),
      },
      resume: pickOneOf(
        video.resume,
        ['auto', 'start', 'ask'],
        defaults.video.resume
      ),
      autoEnqueueNext: pickBoolean(
        video.autoEnqueueNext,
        defaults.video.autoEnqueueNext
      ),
      skipSegments: pickOneOf(
        video.skipSegments,
        ['never', 'button', 'auto'],
        defaults.video.skipSegments
      ),
    },
    subtitles: sanitizeSubtitleStyle(subtitles),
    queue: sanitizeQueuePrefs(asRecord(raw.queue)),
    language: sanitizeLanguagePrefs(asRecord(raw.language)),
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
      snap: pickOneOf(
        mini.snap,
        ['corners', 'edges', 'free'],
        defaults.mini.snap
      ),
    },
    enhance: sanitizeEnhance(raw.enhance),
  }
}
