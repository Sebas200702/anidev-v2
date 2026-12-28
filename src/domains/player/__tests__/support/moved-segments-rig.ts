/**
 * A playing source and others with skip times, for the chapter tests.
 *
 * @module domains/player/__tests__/support/moved-segments-rig
 */
import type { SkipSegment } from '@anime/services/skip-times'
import { loadChapters } from '@player/engines/episode/load-chapters'
import { episodeSessionStore } from '@player/engines/episode/session'
import type {
  EpisodePlaybackSource,
  PlaybackData,
} from '@player/engines/episode/types'
import { episodeItem, hlsSource } from '@player/__tests__/helpers/episode'
import {
  reference,
  rig,
  settle,
  subtitle,
} from '@player/__tests__/support/subtitle-sync-rig'

export const DURATION = 1449.7
/** The same lines timed for the 1420 s cut. */
export const shortCut = reference.map((at) => (at < 700 ? at - 0.9 : at + 7.1))

export const segment = (
  kind: 'Opening' | 'Ending',
  startSeconds: number,
  endSeconds: number
) => ({ kind, startSeconds, endSeconds })
export const theirs = [
  segment('Opening', 27, 115),
  segment('Ending', 1290, 1379),
]
export const guessed: SkipSegment[] = [
  segment('Opening', 60, 150),
  segment('Ending', 1300, 1390),
]

export const source = (
  provider: string,
  over: Partial<EpisodePlaybackSource> = {}
): EpisodePlaybackSource => ({
  ...hlsSource,
  id: `1.${provider}.sub`,
  provider,
  url: `/hls/${provider}/master`,
  ...over,
})

export const texts = { 'sun.es': reference, 'bee.en': shortCut }
export const tracks = [subtitle(1, 'sun', 'es'), subtitle(2, 'bee', 'en')]

export const setup = ({
  playing = source('sun'),
  others = [source('bee', { skipTimes: theirs })],
  dub = [] as EpisodePlaybackSource[],
  list = tracks,
  files = texts as Parameters<typeof rig>[1],
} = {}) => {
  const made = rig(list, files, playing.provider)
  const isDub = dub.includes(playing)
  made.ctx.item = episodeItem()
  made.ctx.playing = playing
  made.ctx.data = {
    ...(made.ctx.data as PlaybackData),
    sources: { sub: isDub ? others : [playing, ...others], dub },
  }
  Object.assign(made.ctx.video, { duration: DURATION })
  return made
}

export const load = async (
  made: ReturnType<typeof rig>,
  fetched: readonly SkipSegment[] = []
) => {
  await loadChapters(made.ctx, DURATION, async () => fetched)
  await settle()
}

export const skips = () =>
  episodeSessionStore
    .getState()
    .chapters.filter(({ title }) => !title.startsWith('Part'))
    .map(({ title, start, end }) => [title, Math.round(start), Math.round(end)])

export const moved = [
  ['Opening', 28, 116],
  ['Ending', 1283, 1372],
]
