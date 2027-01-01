/**
 * What a cast session needs from the playing episode.
 *
 * @module domains/player/engines/episode/cast-target
 */
import type { CastTarget, CastTextTrack } from '@player/types'
import type { EpisodeContext } from './context'
import { episodeSessionStore } from './session'

/** Identity of a subtitle list: the playback poll grows it after the load. */
const tracksKey = (tracks: readonly { srcLang: string }[]) =>
  tracks.map((track) => track.srcLang).join('|')

/** Subtitle fields of the target, read from the episode session. */
const subtitlesOfSession = (): Pick<
  CastTarget,
  'textTracks' | 'activeTextLanguage' | 'watchTextTrack'
> => {
  const { subtitles, subtitleLanguage, isSubtitleOff } =
    episodeSessionStore.getState()
  const textTracks: CastTextTrack[] = subtitles.map((track) => ({
    url: track.src,
    language: track.srcLang,
    label: track.label,
  }))
  return {
    ...(textTracks.length > 0 && {
      textTracks,
      activeTextLanguage: isSubtitleOff
        ? undefined
        : (subtitleLanguage ?? undefined),
    }),
    watchTextTrack: (listener) =>
      episodeSessionStore.subscribe((state, previous) => {
        if (
          state.subtitleLanguage !== previous.subtitleLanguage ||
          state.isSubtitleOff !== previous.isSubtitleOff ||
          tracksKey(state.subtitles) !== tracksKey(previous.subtitles)
        )
          listener(state.isSubtitleOff ? null : state.subtitleLanguage)
      }),
  }
}

/**
 * Stream URL with the quality and audio picked here. The TV cannot choose
 * them itself, and a changed URL is what makes the cast load again.
 */
const castUrlOf = ({
  url,
  format,
  audioLanguage,
}: NonNullable<EpisodeContext['playing']>): string => {
  if (format !== 'hls') return url
  const { quality } = episodeSessionStore.getState()
  const choice = new URLSearchParams()
  if (quality !== 'auto') choice.set('height', String(quality))
  if (audioLanguage) choice.set('audio', audioLanguage)
  return choice.size > 0 ? `${url}?${choice}` : url
}

/** The media playing now, `undefined` until a source is open. */
export const castTargetOf = (ctx: EpisodeContext): CastTarget | undefined => {
  const { item, playing, video } = ctx
  if (!item || !playing) return undefined
  return {
    element: video,
    url: castUrlOf(playing),
    format: playing.format,
    title: item.title,
    subtitle: item.subtitle,
    artworkUrl: item.artworkUrl,
    metadata: {
      kind: 'episode',
      seriesTitle: item.subtitle ?? item.title,
      episode: item.payload.number,
      episodeTitle: item.title,
      images: [item.payload.posterUrl, item.artworkUrl].filter(
        (image): image is string => Boolean(image)
      ),
    },
    position: video.currentTime,
    tv: {
      malId: item.payload.malId,
      number: item.payload.number,
      ...(Number.isFinite(video.duration) && {
        durationSeconds: video.duration,
      }),
      ...(playing.thumbnailsUrl && { storyboardUrl: playing.thumbnailsUrl }),
    },
    ...subtitlesOfSession(),
    watchQuality: (listener) =>
      episodeSessionStore.subscribe((state, previous) => {
        if (state.quality === previous.quality) return
        // A pick that needs another source starts a switch right after this.
        queueMicrotask(() => {
          if (!episodeSessionStore.getState().isSwitching) listener()
        })
      }),
  }
}
