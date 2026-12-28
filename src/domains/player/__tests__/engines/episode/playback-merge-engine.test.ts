/**
 * A poll that inserts a track ahead of held ones reaches the shown subtitle.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createEpisodeEngine } from '@player/engines/episode'
import { pollPlayback } from '@player/engines/episode/playback'
import { resetSession } from '@player/engines/episode/session'
import type {
  EpisodePlaybackSource,
  EpisodeSubtitleTrack,
} from '@player/engines/episode/types'
import { createPlayerStore } from '@player/stores/use-player-store'
import { episodeItem } from '@player/__tests__/helpers/episode'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'
import { toVtt } from '@player/__tests__/support/cue-lists'
import { shortCut, source } from '@player/__tests__/support/moved-segments-rig'
import { track } from '@player/__tests__/support/playback-update-rig'
import {
  FakeTrack,
  playlistsOf,
  reference,
  settle,
} from '@player/__tests__/support/subtitle-sync-rig'

const files: Record<string, string> = {
  'sun.en': toVtt(shortCut),
  'sun.es': toVtt(reference),
  'bee.en': toVtt(shortCut),
  ...playlistsOf('bee', 1420),
}

const answer = (
  pending: boolean,
  sources: EpisodePlaybackSource[],
  subtitles: EpisodeSubtitleTrack[]
) => ({
  data: {
    pending,
    playback: {
      sub: sources,
      dub: [],
      subtitles,
      languages: [
        {
          kind: 'sub',
          language: 'en',
          label: 'English',
          sources: sources.map(({ id }) => id),
        },
      ],
    },
  },
})

const answers = [
  answer(true, [source('sun')], [track(1, 'sun', 'en'), track(2, 'sun', 'es')]),
  answer(
    false,
    [source('sun'), source('bee')],
    [track(1, 'bee', 'en'), track(2, 'sun', 'en'), track(3, 'sun', 'es')]
  ),
]

beforeEach(() => resetSession())

describe('a poll with a track inserted ahead', () => {
  it('corrects the shown own track', async () => {
    const video = new FakeVideo()
    const hls = createFakeHls(undefined, () => video.ready())
    const elements: FakeTrack[] = []
    let polled = 0
    let next: () => void = () => undefined
    const fetchImpl = (async (url: string) => {
      const { pathname } = new URL(url, 'http://localhost')
      if (pathname.endsWith('/playback'))
        return Response.json(answers[polled++])
      const file = files[pathname.split('/vtt/').at(-1) as string]
      return new Response(file ?? '{}', { status: file ? 200 : 401 })
    }) as never
    const engine = createEpisodeEngine({
      createVideo: () => video as unknown as HTMLVideoElement,
      createTrack: () => {
        const element = new FakeTrack()
        elements.push(element)
        return element as unknown as HTMLTrackElement
      },
      store: createPlayerStore(),
      report: vi.fn(),
      driver: { loadHls: async () => hls.Hls, stallMs: 1000 },
      fetchImpl,
      poll: (options) =>
        pollPlayback({
          ...options,
          sleep: () => new Promise<void>((resolve) => (next = resolve)),
        }),
      fetchSegments: async () => [],
    })
    await engine.load(episodeItem(), { signal: new AbortController().signal })
    await settle()

    next()
    await settle()

    const shown = elements.findLast(({ srclang }) => srclang === 'en')
    shown?.load(shortCut)
    expect(shown?.startTimes.at(-1)).toBeCloseTo(reference.at(-1) as number, 0)
  })
})
