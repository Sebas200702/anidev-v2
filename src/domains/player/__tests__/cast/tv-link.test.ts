import { describe, expect, it, vi } from 'vitest'

import { loadTvEpisode } from '@player/cast/tv-facts'
import { withTvScreen } from '@player/cast/tv-link'
import { CAST_NAMESPACE } from '@player/cast/protocol'
import type { CastControl, ReceiverMedia } from '@player/cast/types'
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'

const media: ReceiverMedia = {
  contentUrl: 'https://anidev.app/api/stream/x.m3u8',
  contentType: 'application/x-mpegurl',
  title: 'Like a Fairy Tale',
  startAt: 0,
  tv: { malId: 52991, number: 7, durationSeconds: 1450 },
}

const BODIES: Record<string, unknown> = {
  '/api/anime/52991/full': {
    title: 'Sousou no Frieren',
    year: 2023,
    score: 9.24,
    synopsis: 'A mage.',
    genres: [{ name: 'Adventure' }],
  },
  '/api/anime/52991/media?type=clearlogo&limit=1': [{ url: '/media/logo' }],
  '/api/anime/52991/episodes/7/skip-times?duration=1450': {
    segments: [{ kind: 'Opening', startSeconds: 80, endSeconds: 170 }],
  },
}

const fetchImpl = (async (url: string) => ({
  ok: url in BODIES,
  json: async () => ({ data: BODIES[url] }),
})) as unknown as typeof fetch

const context = () => ({
  fetchImpl,
  chips: ['Subs off'],
  next: { number: 8, title: 'Frieren the Slayer' },
})

describe('loadTvEpisode', () => {
  it('joins the catalog facts with the playing episode', async () => {
    await expect(loadTvEpisode(media, context())).resolves.toMatchObject({
      seriesTitle: 'Sousou no Frieren',
      episodeNumber: 7,
      episodeTitle: 'Like a Fairy Tale',
      score: 9.24,
      logoUrl: '/media/logo',
      durationMinutes: 24,
      skips: [{ label: 'Skip opening', start: 80, end: 170 }],
      next: { number: 8 },
      chips: ['Subs off'],
    })
  })

  it('still describes the episode when the catalog does not answer', async () => {
    const failing = {
      ...context(),
      fetchImpl: (async () => {
        throw new Error('offline')
      }) as unknown as typeof fetch,
    }

    await expect(loadTvEpisode(media, failing)).resolves.toMatchObject({
      seriesTitle: 'Like a Fairy Tale',
      skips: [],
    })
  })
})

describe('withTvScreen', () => {
  const setup = () => {
    let receive: (namespace: string, data: string) => void = () => undefined
    const sent: { type: string }[] = []
    const session = {
      getCastDevice: () => ({ friendlyName: 'Living room TV' }),
      sendMessage: vi.fn(async (_: string, message: object) => {
        sent.push(message as { type: string })
      }),
      addMessageListener: (_: string, listener: typeof receive) => {
        receive = listener
      },
      removeMessageListener: vi.fn(),
    }
    const inner = {
      load: vi.fn(async () => undefined),
      setTextStyle: vi.fn(),
      end: vi.fn(),
    } as unknown as CastControl
    const playNext = vi.fn()
    const control = withTvScreen(inner, session, {
      context,
      style: () => DEFAULT_SUBTITLE_STYLE,
      accent: () => '#ff7eb6',
      playNext,
    })
    return { control, inner, sent, session, playNext, receive: () => receive }
  }

  it('sends the screen, the style and the episode after a load', async () => {
    const { control, sent } = setup()

    await control.load(media)
    await vi.waitFor(() => expect(sent).toHaveLength(3))

    expect(sent.map((message) => message.type).sort()).toEqual([
      'episode',
      'subtitle-style',
      'ui',
    ])
  })

  it('plays the next episode when the TV asks and detaches on end', () => {
    const { control, receive, playNext, session } = setup()

    receive()(CAST_NAMESPACE, '{"v":1,"type":"next"}')
    control.end()

    expect(playNext).toHaveBeenCalledOnce()
    expect(session.removeMessageListener).toHaveBeenCalledOnce()
  })
})
