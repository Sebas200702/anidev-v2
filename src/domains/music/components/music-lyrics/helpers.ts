/**
 * @module domains/music/components/music-lyrics/helpers
 * @remarks Pure helpers of the lyrics section: which tabs have data, which
 * translation languages exist, and what text a line shows under a tab.
 */
import type { LyricsData } from '@player/services/lyrics/types'
import type { LyricLine } from '@player/utils/lyric-timing'
import type { MusicLyrics } from '@music/services/music-lyrics/types'

/** The three tabs of the lyrics section. */
export type LyricTab = 'original' | 'romaji' | 'translation'

/** A translation language available in the lyrics. */
export type TranslationLayer = 'es' | 'en' | 'translation'

export interface LyricTabOption {
  id: LyricTab
  label: string
  isDisabled: boolean
  reason?: string
}

const TRANSLATION_LABELS: Record<TranslationLayer, string> = {
  es: 'Español',
  en: 'English',
  translation: 'Traducción',
}

/** Translation languages some line has, Spanish first. */
export const getTranslationLayers = (
  lines: LyricLine[]
): { id: TranslationLayer; label: string }[] =>
  (['es', 'en', 'translation'] as const)
    .filter((layer) => lines.some((line) => line[layer]))
    .map((id) => ({ id, label: TRANSLATION_LABELS[id] }))

/** The tabs, each disabled with its reason when no line has that layer. */
export const getLyricTabs = (lines: LyricLine[]): LyricTabOption[] => {
  const hasRomaji = lines.some((line) => line.romaji)
  const hasTranslation = getTranslationLayers(lines).length > 0
  return [
    { id: 'original', label: 'Original', isDisabled: false },
    {
      id: 'romaji',
      label: 'Romaji',
      isDisabled: !hasRomaji,
      ...(hasRomaji ? {} : { reason: 'Esta letra no tiene romaji' }),
    },
    {
      id: 'translation',
      label: 'Traducción',
      isDisabled: !hasTranslation,
      ...(hasTranslation ? {} : { reason: 'Esta letra no tiene traducción' }),
    },
  ]
}

/** Text of a line under a tab; a line missing that layer shows its original. */
export const getLineText = (
  line: LyricLine,
  tab: LyricTab,
  translationLayer: TranslationLayer
): string => {
  if (tab === 'romaji') return line.romaji ?? line.text
  if (tab === 'translation') return line[translationLayer] ?? line.text
  return line.text
}

/**
 * What the island needs from the stored lyrics. Lyrics count as synced only
 * when every line has a time; anything else is shown as plain text.
 */
export const toLyricsData = (lyrics: MusicLyrics | null): LyricsData | null => {
  if (!lyrics || lyrics.lines.length === 0) return null
  return {
    lines: lyrics.lines,
    isSynced:
      lyrics.synced &&
      lyrics.lines.every((line) => typeof line.timeMs === 'number'),
    isPending: false,
  }
}
