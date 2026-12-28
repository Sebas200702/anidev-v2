/**
 * A playing source whose playback list changes between polls.
 *
 * @module domains/player/__tests__/support/playback-update-rig
 */
import { followPlayback } from '@player/engines/episode/playback-update'
import { subtitlesOf } from '@player/engines/episode/selection'
import { patchSession } from '@player/engines/episode/session'
import { showSubtitles } from '@player/engines/episode/subtitle-sync'
import type {
  EpisodePlaybackSource,
  EpisodeSubtitleTrack,
  PlaybackData,
} from '@player/engines/episode/types'
import { episodeItem } from '@player/__tests__/helpers/episode'
import {
  DURATION,
  shortCut,
  source,
} from '@player/__tests__/support/moved-segments-rig'
import {
  playlistsOf,
  reference,
  rig,
  settle,
} from '@player/__tests__/support/subtitle-sync-rig'

/** `sun.en` and `bee.en` are timed for the shorter cut, the rest is right. */
const files = {
  'sun.en': shortCut,
  'sun.es': reference,
  'sun.de': reference,
  'bee.en': shortCut,
  'hop.fr': reference.map((at) => at),
  'opensubtitles.en': reference.map((at, index) => at + (index % 9) * 0.7),
  ...playlistsOf('bee', 1420),
}

/** A track signed again each time: only the file part of the URL stays. */
export const track = (
  id: number,
  provider: string,
  language: string,
  signature = 'first'
): EpisodeSubtitleTrack => ({
  id,
  provider,
  language,
  label: language.toUpperCase(),
  url: `/api/stream/${signature}/vtt/${provider}.${language}`,
})

export const make = (
  subtitles: EpisodeSubtitleTrack[],
  sources: EpisodePlaybackSource[]
) => {
  const setup = rig(subtitles, files)
  const data = () => setup.ctx.data as PlaybackData
  setup.ctx.item = episodeItem()
  setup.ctx.playing = sources[0] ?? source('sun')
  setup.ctx.data = { ...data(), sources: { sub: sources, dub: [] } }
  Object.assign(setup.ctx.video, { duration: DURATION })
  return { ...setup, data }
}

/** A poll lands, as the engine takes it. */
export const arrive = (
  setup: ReturnType<typeof make>,
  subtitles: EpisodeSubtitleTrack[],
  sources: EpisodePlaybackSource[]
) => {
  const previous = setup.data()
  setup.ctx.data = {
    ...previous,
    subtitles,
    sources: { sub: sources, dub: [] },
  }
  followPlayback(setup.ctx, previous)
}

export const playEnglish = async ({ ctx }: ReturnType<typeof make>) => {
  const list = subtitlesOf(ctx)
  patchSession({ subtitles: list, subtitleLanguage: 'en' })
  showSubtitles(ctx, list, 'EN')
  await settle()
}

export const isOnTime = (
  setup: ReturnType<typeof make>,
  language = 'en'
): boolean => {
  const last = setup.shown(language).startTimes.at(-1) as number
  return Math.abs(last - (reference.at(-1) as number)) < 0.5
}
