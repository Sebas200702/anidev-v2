/**
 * Derives the language options of an episode from its signed playback.
 *
 * @module domains/anime/services/anime-episodes/playback-languages
 * @remarks
 * The player offers languages, not servers. Each option carries its ordered
 * candidate source ids; the order of `playback.sub` / `playback.dub` (already
 * health-ranked by the streaming service) is preserved inside every option.
 */
import type {
  AnimeEpisodePlayback,
  PlaybackLanguageOption,
} from '@anime/types/anime-episode.d-types'
import { getLanguageLabel } from '../../../streaming/languages'

type PlaybackSources = Pick<AnimeEpisodePlayback, 'sub' | 'dub' | 'subtitles'>

const optionKey = (kind: PlaybackLanguageOption['kind'], language: string) =>
  `${kind}:${language}`

const addOption = (
  options: Map<string, PlaybackLanguageOption>,
  kind: PlaybackLanguageOption['kind'],
  language: string,
  sourceId: number
): void => {
  const key = optionKey(kind, language)
  const existing = options.get(key)
  if (!existing) {
    options.set(key, {
      kind,
      language,
      label: getLanguageLabel(language),
      sources: [sourceId],
    })
    return
  }
  if (!existing.sources.includes(sourceId)) existing.sources.push(sourceId)
}

const buildSubOptions = (
  { sub, subtitles }: PlaybackSources,
  options: Map<string, PlaybackLanguageOption>
): void => {
  const softsubSources = sub.filter(
    ({ subtitleType }) => subtitleType === 'softsub'
  )
  // Softsub first: the same language may also come hardsubbed, and a
  // selectable track is the better pick.
  for (const { language } of subtitles) {
    for (const { id } of softsubSources) addOption(options, 'sub', language, id)
  }
  for (const { id, subtitleType, hardsubLanguage } of sub) {
    if (subtitleType === 'hardsub' && hardsubLanguage) {
      addOption(options, 'sub', hardsubLanguage, id)
    }
  }
  const reachable = new Set(
    [...options.values()].flatMap(({ sources }) => sources)
  )
  // A sub source without any subtitle stays playable under its audio language.
  for (const { id, audioLanguage } of sub) {
    if (!reachable.has(id)) addOption(options, 'sub', audioLanguage, id)
  }
}

/**
 * Builds the language options (`sub` first, then `dub`) of one episode.
 *
 * @param playback - Signed sources already ordered by health and priority
 * @returns One option per available sub language and per distinct dub audio
 * language, each with its ordered candidate source ids
 *
 * @example
 * ```ts
 * buildPlaybackLanguages(playback)
 * // [{ kind: 'sub', language: 'es', label: 'Español', sources: [2, 3, 1] }, …]
 * ```
 */
export const buildPlaybackLanguages = (
  playback: PlaybackSources
): PlaybackLanguageOption[] => {
  const options = new Map<string, PlaybackLanguageOption>()
  buildSubOptions(playback, options)
  for (const { id, audioLanguage } of playback.dub) {
    addOption(options, 'dub', audioLanguage, id)
  }
  return [...options.values()]
}
