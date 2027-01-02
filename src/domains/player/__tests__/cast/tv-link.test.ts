import { describe, expect, it, vi } from 'vitest'

import { loadTvEpisode } from '@player/cast/tv-facts'
import { withTvScreen } from '@player/cast/tv-link'
import { CAST_NAMESPACE, DEFAULT_TV_UI } from '@player/cast/protocol'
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
  '/api/anime/52991/episodes/7': { imageUrl: '/media/episode/9/thumbnail' },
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
      thumbnailUrl: '/media/episode/9/thumbnail',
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
    const sent: {
      type: string
      title?: string
      episode?: { score?: number }
    }[] = []
    let changeUi: () => void = () => undefined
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
      getSnapshot: () => ({ position: 12 }),
      subscribe: () => () => undefined,
      load: vi.fn(async () => undefined),
      setTextStyle: vi.fn(),
      setTextTrack: vi.fn(),
      setRate: vi.fn(),
      end: vi.fn(),
    } as unknown as CastControl
    const playNext = vi.fn()
    const confirm = vi.fn()
    let chips = ['Audio Japanese', 'Auto quality']
    let changeSkip: (label: string) => void = () => undefined
    const control = withTvScreen(inner, session, {
      playPrevious: vi.fn(),
      queue: () => undefined,
      jumpTo: vi.fn(),
      track: () => undefined,
      reading: () => undefined,
      watchReading: () => () => undefined,
      switchingTo: () => undefined,
      playingUid: () => undefined,
      turnPage: vi.fn(),
      context: () => ({ ...context(), chips }),
      watchSkip: (listener) => {
        changeSkip = listener
        return () => undefined
      },
      style: () => DEFAULT_SUBTITLE_STYLE,
      ui: () => ({ ...DEFAULT_TV_UI, accent: '#ff7eb6' }),
      watchUi: (listener) => {
        changeUi = listener
        return () => undefined
      },
      playNext,
      confirm,
    })
    return {
      confirm,
      setChips: (next: string[]) => {
        chips = next
      },
      changeSkip: (label: string) => changeSkip(label),
      control,
      inner,
      sent,
      session,
      playNext,
      receive: () => receive,
      changeUi: () => changeUi(),
    }
  }

  it('describes the episode before the media loads, then completes it', async () => {
    const { control, inner, sent } = setup()
    let atLoad: string[] = []
    vi.mocked(inner.load).mockImplementation(async () => {
      atLoad = sent.map((message) => message.type)
    })

    await control.load(media)
    await vi.waitFor(() => expect(sent).toHaveLength(4))

    expect(atLoad).toEqual(['ui', 'subtitle-style', 'episode'])
    expect(sent[2]?.episode?.score).toBe(undefined)
    expect(sent[3]?.episode?.score).toBe(9.24)
  })

  it('keeps the full facts on the TV when the same episode reloads', async () => {
    const { control, sent } = setup()
    await control.load(media)
    await vi.waitFor(() => expect(sent).toHaveLength(4))

    await control.load({
      ...media,
      contentUrl: `${media.contentUrl}?height=720`,
    })
    await vi.waitFor(() => expect(sent).toHaveLength(7))

    expect(sent.at(-1)?.episode?.score).toBe(9.24)
  })

  it('loads the source again when the TV asks', async () => {
    const { control, inner, receive } = setup()
    await control.load(media)

    receive()(CAST_NAMESPACE, JSON.stringify({ v: 1, type: 'retry' }))

    await vi.waitFor(() => expect(inner.load).toHaveBeenCalledTimes(2))
  })

  it('sends the TV screen settings when they change', () => {
    const { changeUi, sent } = setup()

    changeUi()

    expect(sent).toMatchObject([{ type: 'ui', ui: { accent: '#ff7eb6' } }])
  })

  it('confirms to the viewer what reached the TV', async () => {
    const { control, changeUi, confirm } = setup()
    await control.load(media)
    expect(confirm).not.toHaveBeenCalled()

    changeUi()
    control.setTextTrack('es')

    await vi.waitFor(() => expect(confirm).toHaveBeenCalledTimes(2))
    expect(confirm.mock.calls.map(([change]) => change).sort()).toEqual([
      'settings',
      'subtitles',
    ])
  })

  it('tells both screens about speed, quality, audio and skipping', async () => {
    const { control, confirm, sent, setChips, changeSkip } = setup()
    await control.load(media)
    control.setRate(1)
    control.setRate(1.5)
    control.setRate(1.5)
    setChips(['Audio English', '720p'])
    await control.load({ ...media, contentUrl: `${media.contentUrl}?h=720` })
    setChips(['Audio English', '1080p'])
    await control.load({ ...media, contentUrl: `${media.contentUrl}?h=1080` })
    changeSkip('Auto skip')

    await vi.waitFor(() => expect(confirm).toHaveBeenCalledTimes(4))
    expect(confirm.mock.calls).toEqual(
      expect.arrayContaining([
        ['speed', '1.5x'],
        ['audio', 'English'],
        ['quality', '1080p'],
        ['skip', 'Auto skip'],
      ])
    )
    expect(
      sent.filter(({ type }) => type === 'notice').map((m) => m.title)
    ).toEqual(
      expect.arrayContaining([
        'Speed 1.5x',
        'Audio English',
        'Quality 1080p',
        'Auto skip',
      ])
    )
  })

  it('plays the next episode when the TV asks and detaches on end', () => {
    const { control, receive, playNext, session } = setup()

    receive()(CAST_NAMESPACE, '{"v":1,"type":"next"}')
    control.end()

    expect(playNext).toHaveBeenCalledOnce()
    expect(session.removeMessageListener).toHaveBeenCalledOnce()
  })
})
