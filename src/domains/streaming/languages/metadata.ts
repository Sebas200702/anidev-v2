/**
 * Audio and subtitle delivery metadata for a playback source.
 *
 * @module domains/streaming/languages/metadata
 */
import { normalizeSubtitleLanguage } from './normalize'
import type {
  SourceLanguageColumns,
  SourceLanguageMetadata,
  SubtitleType,
} from './types'

const canonicalOrNull = (raw: string | null | undefined): string | null =>
  raw ? (normalizeSubtitleLanguage(raw)?.code ?? null) : null

/**
 * Resolves audio language and subtitle delivery metadata for a playback source.
 *
 * @param provider - Upstream provider key (`jkanime`, `sun`, `hop`, `bee`, …)
 * @param audio - Audio group (`sub` or `dub`)
 * @param hasExternalSubtitles - Whether the episode has external softsub tracks
 * @param columns - Row `audioLanguage` / `hardsubLanguage`; when present they
 * win over the guess, when null/unknown the guess below applies
 * @returns Resolved language and subtitle delivery metadata
 */
export const resolveSourceLanguageMetadata = (
  provider: string,
  audio: 'sub' | 'dub',
  hasExternalSubtitles: boolean,
  columns: SourceLanguageColumns = {}
): SourceLanguageMetadata => {
  const rowAudio = canonicalOrNull(columns.audioLanguage)
  const rowHardsub = canonicalOrNull(columns.hardsubLanguage)
  const isJkanime = provider.toLowerCase() === 'jkanime'
  const hardsubLanguage = rowHardsub ?? (isJkanime ? 'es' : null)
  if (hardsubLanguage) {
    return {
      audioLanguage: rowAudio ?? 'ja',
      subtitleType: 'hardsub',
      hardsubLanguage,
      hasSubtitles: true,
    }
  }
  const subtitleType: SubtitleType = hasExternalSubtitles ? 'softsub' : 'none'
  return {
    audioLanguage: rowAudio ?? (audio === 'dub' ? 'en' : 'ja'),
    subtitleType,
    hardsubLanguage: null,
    hasSubtitles: hasExternalSubtitles,
  }
}
