/**
 * Derives the language options of an episode from its signed playback.
 *
 * @module domains/anime/services/anime-episodes/playback-languages
 * @remarks
 * The player offers languages, not servers. Each option carries its ordered
 * candidate source ids; the order of `playback.sub` / `playback.dub` (already
 * health-ranked by the streaming service) is preserved inside every option,
 * except that a `sub` option lists the sources with their own track first.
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
  sourceId: string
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

/**
 * Sources that can play a subtitle language, those with their own track first.
 *
 * @remarks A track belongs to the source of its provider (its timing matches
 * that video); one no source owns (OpenSubtitles) fits any of them, but a
 * borrowed track can drift, so the borrowing sources go last.
 */
const carriersOf = (
  language: string,
  sources: PlaybackSources['sub'],
  subtitles: PlaybackSources['subtitles']
): PlaybackSources['sub'] => {
  const providers = new Set(sources.map(({ provider }) => provider))
  const owners = new Set(
    subtitles
      .filter((track) => track.language === language)
      .map(({ provider }) => provider)
  )
  const isShared = [...owners].some(
    (provider) => !provider || !providers.has(provider)
  )
  const own = sources.filter(({ provider }) => owners.has(provider))
  const borrowing = sources.filter(({ provider }) => !owners.has(provider))
  return isShared ? [...own, ...borrowing] : own
}

const buildSubOptions = (
  { sub, subtitles }: PlaybackSources,
  options: Map<string, PlaybackLanguageOption>
): void => {
  // Hardsub sources never carry a separate track: they only feed `hardsub`.
  const trackSources = sub.filter(
    ({ subtitleType }) => subtitleType !== 'hardsub'
  )
  for (const language of new Set(subtitles.map((track) => track.language)))
    for (const { id } of carriersOf(language, trackSources, subtitles))
      addOption(options, 'sub', language, id)
  const reachable = new Set(
    [...options.values()].flatMap(({ sources }) => sources)
  )
  // A track-less, hardsub-less sub source stays playable under its audio
  // language (raw audio), so an episode never ends up with nothing to pick.
  for (const { id, audioLanguage } of trackSources) {
    if (!reachable.has(id)) addOption(options, 'sub', audioLanguage, id)
  }
}

const buildHardsubOptions = (
  { sub }: PlaybackSources,
  options: Map<string, PlaybackLanguageOption>
): void => {
  // A hardsub source without a known language cannot be labelled: skipped.
  for (const { id, subtitleType, hardsubLanguage } of sub) {
    if (subtitleType === 'hardsub' && hardsubLanguage) {
      addOption(options, 'hardsub', hardsubLanguage, id)
    }
  }
}

/**
 * Builds the language options of one episode, in `sub`, `hardsub`, `dub`
 * order.
 *
 * @param playback - Signed sources already ordered by health and priority
 * @returns One `sub` option per separate-track language (non-hardsub sources
 * only), one `hardsub` option per distinct hardsub language (hardsub sources
 * only) and one `dub` option per distinct dub audio language, each with its
 * ordered candidate source ids
 *
 * @example
 * ```ts
 * buildPlaybackLanguages(playback)
 * // [{ kind: 'sub', language: 'es', label: 'Español', sources: [2, 3] },
 * //  { kind: 'hardsub', language: 'es', label: 'Español', sources: [1] }, …]
 * ```
 */
export const buildPlaybackLanguages = (
  playback: PlaybackSources
): PlaybackLanguageOption[] => {
  const options = new Map<string, PlaybackLanguageOption>()
  buildSubOptions(playback, options)
  buildHardsubOptions(playback, options)
  for (const { id, audioLanguage } of playback.dub) {
    addOption(options, 'dub', audioLanguage, id)
  }
  return [...options.values()]
}
