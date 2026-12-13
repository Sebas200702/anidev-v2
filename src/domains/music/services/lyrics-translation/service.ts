/**
 * Cached, context-aware machine translation of lyrics.
 *
 * @module domains/music/services/lyrics-translation/service
 * @remarks
 * Off unless a provider is configured. Results are cached per song, language
 * and text hash with a long TTL; failures are never cached, so the next toggle
 * retries.
 */
import {
  LYRICS_TRANSLATION_CHUNK_LINES,
  LYRICS_TRANSLATION_VERSION,
} from '@music/constants'
import type { TranslationProvider } from './provider'
import { recomposeLine, splitSegments } from './segments'

/** Cache port of the service. */
export interface TranslationCache {
  get(key: string): Promise<(string | null)[] | null>
  set(key: string, value: (string | null)[]): Promise<void>
}

/** Translator used by the lyrics service. */
export interface LyricsTranslator {
  isEnabled: boolean
  /**
   * Translated lines aligned with `lines`: `null` where no usable translation
   * exists (the UI then shows the original); `undefined` when unavailable.
   */
  translate(
    musicId: number,
    target: string,
    lines: string[],
    source: string
  ): Promise<(string | null)[] | undefined>
}

const hashText = (text: string): string => {
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(36)
}

const isSame = (a: string, b: string): boolean =>
  a.trim().toLowerCase() === b.trim().toLowerCase()

/** Translates `units` as one stanza; per unit only if the split mismatches. */
const translateChunk = async (
  provider: TranslationProvider,
  units: string[],
  request: { source: string; target: string }
): Promise<string[]> => {
  const [joined] = await provider.translate([units.join('\n')], request)
  const split = (joined ?? '').split('\n')
  if (split.length === units.length) return split
  return provider.translate(units, request)
}

/** One retry for a unit that came back unchanged, with its neighbours. */
const retryWithContext = async (
  provider: TranslationProvider,
  units: string[],
  index: number,
  request: { source: string; target: string }
): Promise<string | null> => {
  const window = units.slice(Math.max(0, index - 1), index + 2)
  const position = index - Math.max(0, index - 1)
  const [joined] = await provider.translate([window.join('\n')], request)
  const split = (joined ?? '').split('\n')
  const text = split.length === window.length ? split[position] : undefined
  return text && !isSame(text, units[index]) ? text : null
}

const translateUnits = async (
  provider: TranslationProvider,
  units: string[],
  request: { source: string; target: string }
): Promise<(string | null)[]> => {
  const out: (string | null)[] = []
  const size = LYRICS_TRANSLATION_CHUNK_LINES
  for (let start = 0; start < units.length; start += size) {
    const chunk = units.slice(start, start + size)
    const translated = await translateChunk(provider, chunk, request)
    for (const [offset, text] of translated.entries()) {
      const unit = chunk[offset]
      out.push(
        text.trim() && !isSame(text, unit)
          ? text
          : await retryWithContext(provider, units, start + offset, request)
      )
    }
  }
  return out
}

/** Builds a translator over `provider` (disabled when absent). */
export const createLyricsTranslationService = ({
  provider,
  cache,
}: {
  provider?: TranslationProvider
  cache: TranslationCache
}): LyricsTranslator => ({
  isEnabled: provider !== undefined,
  async translate(musicId, target, lines, source) {
    if (!provider) return undefined
    const key = `v${LYRICS_TRANSLATION_VERSION}:${musicId}:${target}:${hashText(lines.join('\n'))}`
    const cached = await cache.get(key)
    if (cached && cached.length === lines.length) return cached
    const parts = lines.map(splitSegments)
    const units = parts.flatMap((part) => part.cjk)
    if (units.length === 0) return undefined
    try {
      const translated = await translateUnits(provider, units, {
        source,
        target,
      })
      let cursor = 0
      const aligned = parts.map((part) => {
        const own = translated.slice(cursor, cursor + part.cjk.length)
        cursor += part.cjk.length
        return recomposeLine(part, own)
      })
      await cache.set(key, aligned)
      return aligned
    } catch {
      return undefined
    }
  },
})
