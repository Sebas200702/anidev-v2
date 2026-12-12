/**
 * Language selection of the watch section.
 *
 * @module anime/components/videojs-episode-player/use-language-selection
 * @remarks
 * Owns the chosen language option and the source fallback over that option's
 * candidates only, so a failing source never lands the viewer in another
 * language. Switching language keeps the playing source when the new option
 * also lists it (a softsub track switch does not reload the video). While
 * playback hydrates, a selection is made once when the first option arrives
 * and never changed automatically afterwards.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { EpisodePlaybackSource } from '../episode-player/types'
import {
  chooseInitialLanguage,
  languageKey,
  type PlaybackLanguageOption,
  preferredLanguages,
  resolveOptionSources,
} from '@player/engines/episode/languages'
import { type SourceFallback, useSourceFallback } from './use-source-fallback'

interface Params {
  languages: readonly PlaybackLanguageOption[]
  sources: readonly EpisodePlaybackSource[]
  preferredLanguage?: string
}

export interface LanguageSelection {
  selected: PlaybackLanguageOption | undefined
  /** Candidates of the chosen option, in fallback order. */
  candidates: readonly EpisodePlaybackSource[]
  fallback: SourceFallback
  select: (key: string) => void
}

const initialKey = (
  languages: readonly PlaybackLanguageOption[],
  preferredLanguage?: string
): string | null => {
  const initial = chooseInitialLanguage(
    languages,
    preferredLanguages(preferredLanguage)
  )
  return initial ? languageKey(initial) : null
}

export const useLanguageSelection = ({
  languages,
  sources,
  preferredLanguage,
}: Params): LanguageSelection => {
  const [selectedKey, setSelectedKey] = useState(() =>
    initialKey(languages, preferredLanguage)
  )
  // Options that arrive after mount (pending playback) pick once, never again.
  useEffect(() => {
    if (selectedKey !== null) return
    const key = initialKey(languages, preferredLanguage)
    if (key !== null) setSelectedKey(key)
  }, [selectedKey, languages, preferredLanguage])
  const selected = languages.find(
    (option) => languageKey(option) === selectedKey
  )
  const candidates = useMemo(
    () => resolveOptionSources(selected, sources),
    [selected, sources]
  )
  const fallback = useSourceFallback(candidates)
  const { reset, selectSource } = fallback
  const playingId = fallback.source?.id

  const select = useCallback(
    (key: string) => {
      const next = languages.find((option) => languageKey(option) === key)
      if (!next) return
      reset()
      if (playingId !== undefined && next.sources.includes(playingId)) {
        selectSource(playingId)
      }
      setSelectedKey(key)
    },
    [languages, playingId, reset, selectSource]
  )

  return { selected, candidates, fallback, select }
}
