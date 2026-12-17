/**
 * Validation of the queue, mini player and language preferences.
 *
 * @module domains/player/services/persistence/extra-prefs
 */
import { DEFAULT_PREFS } from '@player/constants'
import type { LanguagePrefs, MiniUsePrefs, QueuePrefs } from '@player/types'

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
