/**
 * The sources of a queued episode, in the language the viewer was on.
 *
 * @module domains/player/cast/tv-solo/episode
 */
import type { TvQueue } from '@player/cast/protocol'
import { castStreamUrl } from '@player/engines/episode/cast-url'
import {
  chooseInitialLanguage,
  type PlaybackLanguageOption,
  resolveOptionSources,
} from '@player/engines/episode/languages/options'
import { toPlayerSubtitles } from '@player/engines/episode/languages/subtitles'
import { getPlaybackUrl, pollPlayback } from '@player/engines/episode/playback'
import type {
  EpisodePlaybackSource,
  PlaybackData,
} from '@player/engines/episode/types'
import type { CastTarget } from '@player/types'
import type { Opener, OpenOptions } from './types'

type Choice = TvQueue['choice']
/** The option the viewer was on, else the closest to it. */
const optionFor = (
  languages: readonly PlaybackLanguageOption[],
  { kind, language, tags, audio }: Choice
) => {
  const same = languages.find(
    (option) => option.kind === kind && option.language === language
  )
  if (same) return { option: same, isSame: true }
  const wanted = language ? [language, ...tags] : tags
  let first = audio
  if (kind) first = kind === 'dub' ? 'dub' : 'sub'
  return {
    option: chooseInitialLanguage(languages, wanted, first),
    isSame: false,
  }
}

/** Waits for the wanted language while the server still finds sources. */
const readPlayback = (
  malId: number,
  number: number,
  choice: Choice,
  { signal, poll = pollPlayback }: OpenOptions
) =>
  new Promise<PlaybackData | undefined>((resolve) => {
    const enough = new AbortController()
    // `AbortSignal.any` is newer than the browser of many TVs.
    signal.addEventListener('abort', () => enough.abort())
    let held: PlaybackData | undefined
    void poll({
      url: getPlaybackUrl(malId, number),
      signal: enough.signal,
      onData(data) {
        held = data
        const { option, isSame } = optionFor(data.languages, choice)
        if (!isSame || !option?.sources.length) return
        resolve(data)
        enough.abort()
      },
    }).finally(() => resolve(held))
  })

export const openEpisode: Opener = async (item, { choice }, options) => {
  if (item.media.kind !== 'episode') return []
  const { malId, number } = item.media
  const data = await readPlayback(malId, number, choice, options)
  if (!data) return []
  const { option } = optionFor(data.languages, choice)
  const all = [...data.sources.sub, ...data.sources.dub]
  const targetOf = (source: EpisodePlaybackSource): CastTarget => {
    const tracks =
      option?.kind === 'sub'
        ? toPlayerSubtitles(data.subtitles, option.language, source.provider)
        : []
    return {
      url: castStreamUrl(source, choice.height),
      format: source.format,
      title: item.title,
      subtitle: item.subtitle,
      artworkUrl: item.artworkUrl,
      metadata: {
        kind: 'episode',
        seriesTitle: item.subtitle ?? item.title,
        episode: number,
        episodeTitle: item.title,
        images: [`/media/anime/${malId}/poster/large`],
      },
      position: 0,
      tv: { malId, number, storyboardUrl: source.thumbnailsUrl },
      textTracks: tracks.map(({ src, srcLang, label }) => ({
        url: src,
        language: srcLang,
        label,
      })),
      activeTextLanguage: choice.isSubtitleOff
        ? undefined
        : tracks.find((track) => track.default)?.srcLang,
    }
  }
  return resolveOptionSources(option, all).map(targetOf)
}
