/**
 * Languages that arrive in later polls: auto-upgrade, offer, ordering.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { createEpisodeEngine } from '@player/engines/episode'
import { writeLocalProgress } from '@player/engines/episode/progress'
import { writeLanguagePref } from '@player/engines/episode/language-pref'
import {
  episodeControls,
  episodeSessionStore,
  patchSession,
} from '@player/engines/episode/session'
import type {
  PlaybackData,
  PlaybackLanguageOption,
} from '@player/engines/episode/types'
import { askChoice } from '@player/services/ask-choice'
import { createPlayerStore } from '@player/stores/use-player-store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { episodeItem, hlsSource } from '@player/__tests__/helpers/episode'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'

vi.mock('@player/services/ask-choice', () => ({
  askChoice: vi.fn(async () => null),
}))

const en = { ...hlsSource, id: '1.en', priority: 1, url: '/s/en' }
const es = { ...hlsSource, id: '1.es', priority: 1, url: '/s/es' }
const subEn: PlaybackLanguageOption = {
  kind: 'sub',
  language: 'en',
  label: 'English',
  sources: [en.id],
}
const subEs: PlaybackLanguageOption = {
  kind: 'sub',
  language: 'es',
  label: 'Español',
  sources: [es.id],
}

const first: PlaybackData = {
  sources: { sub: [en], dub: [] },
  subtitles: [],
  languages: [subEn],
}
const later: PlaybackData = {
  sources: { sub: [en, es], dub: [] },
  subtitles: [],
  languages: [subEn, subEs],
}

interface SetupOptions {
  fallback?: string
  /** Playback is complete at the first answer. */
  isComplete?: boolean
  first?: PlaybackData
  resume?: 'auto' | 'ask'
}

const setup = ({
  fallback = 'en',
  isComplete,
  first: head = first,
  resume,
}: SetupOptions = {}) => {
  localStorage.setItem(
    'anidev:player:prefs',
    JSON.stringify({ language: { preferred: 'es', fallback, audio: 'sub' } })
  )
  const store = createPlayerStore()
  if (resume)
    store.setState((state) => ({
      prefs: { ...state.prefs, video: { ...state.prefs.video, resume } },
    }))
  const video = new FakeVideo()
  const hls = createFakeHls(undefined, () => video.ready())
  let publish: (data: PlaybackData) => void = () => undefined
  let end: () => void = () => undefined
  const polls: Array<{
    publish: (data: PlaybackData) => void
    end: () => void
  }> = []
  const engine = createEpisodeEngine({
    createVideo: () => video as unknown as HTMLVideoElement,
    createTrack: () => ({ dataset: {} }) as never,
    store,
    report: vi.fn(),
    driver: { loadHls: async () => hls.Hls, stallMs: 1000 },
    fetchImpl: (async () => new Response('{}', { status: 401 })) as never,
    poll: ({ onData }) =>
      new Promise<void>((resolve) => {
        publish = onData
        end = resolve
        polls.push({ publish: onData, end: resolve })
        onData(head)
        if (isComplete) resolve()
      }),
    fetchSegments: async () => [],
  })
  const abort = new AbortController()
  const load = () => engine.load(episodeItem(), { signal: abort.signal })
  const switched = () =>
    vi.waitFor(() =>
      expect(episodeSessionStore.getState().isSwitching).toBe(false)
    )
  return {
    polls,
    engine,
    video,
    hls,
    load,
    abort,
    switched,
    publish: (d: PlaybackData) => publish(d),
    end: () => end(),
  }
}

beforeEach(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  })
  vi.mocked(askChoice).mockReset()
  vi.mocked(askChoice).mockResolvedValue(null)
})
afterEach(() => vi.unstubAllGlobals())

describe('late language: near the start (S1)', () => {
  it('moves to a better preferred option that a later poll brings', async () => {
    const t = setup()
    await t.load()
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:en')
    t.video.currentTime = 4
    t.publish(later)
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:es')
    await t.switched()
    expect(t.hls.instances.at(-1)?.url).toBe('/s/es')
    expect(t.hls.instances.at(-1)?.config).toMatchObject({ startPosition: 4 })
    expect(askChoice).not.toHaveBeenCalled()
  })

  it('does not remember the automatic move as the viewer pick', async () => {
    const t = setup()
    await t.load()
    t.publish(later)
    await t.switched()
    expect(
      localStorage.getItem('anidev:player:episode-language:52991')
    ).toBeNull()
  })

  it('does nothing when the new option is not better than the current one', async () => {
    const t = setup()
    await t.load()
    t.publish({
      ...later,
      languages: [
        subEn,
        {
          kind: 'dub' as const,
          language: 'fr',
          label: 'Français',
          sources: [es.id],
        },
      ],
    })
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:en')
    expect(t.hls.instances).toHaveLength(1)
  })

  it('keeps a language the viewer picked by hand', async () => {
    const t = setup({ first: later })
    await t.load()
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:es')
    episodeControls.selectLanguage('sub:en')
    await t.switched()
    t.publish({ ...later, languages: [...later.languages] })
    await t.switched()
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:en')
  })

  it('keeps a server the viewer picked by hand', async () => {
    const t = setup()
    await t.load()
    episodeControls.selectServer(
      episodeSessionStore.getState().servers[0]?.id ?? ''
    )
    await t.switched()
    t.publish(later)
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:en')
  })

  it('keeps the per-anime saved choice', async () => {
    const t = setup()
    writeLanguagePref(52991, { key: 'sub:en', isSubtitleOff: false })
    await t.load()
    t.publish(later)
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:en')
    expect(askChoice).not.toHaveBeenCalled()
  })

  it('does not start another switch over an in-flight viewer switch', async () => {
    const t = setup({
      first: { ...later, languages: [subEn, { ...subEs, language: 'fr' }] },
    })
    await t.load()
    episodeControls.selectLanguage('sub:fr')
    // The viewer's own switch is running: the poll must not start another.
    t.publish(later)
    await t.switched()
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:fr')
  })

  it('ignores a poll result of an episode that was replaced', async () => {
    const t = setup()
    await t.load()
    const stalePublish = t.publish
    t.abort.abort()
    t.video.currentTime = 3
    stalePublish(later)
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:en')
    expect(t.hls.instances).toHaveLength(1)
  })
})

describe('late language: past the start (S2)', () => {
  it('offers the better option once and switches when accepted', async () => {
    const t = setup()
    await t.load()
    t.video.currentTime = 300
    vi.mocked(askChoice).mockResolvedValue('sub:es')
    t.publish(later)
    await vi.waitFor(() =>
      expect(episodeSessionStore.getState().selectedKey).toBe('sub:es')
    )
    expect(askChoice).toHaveBeenCalledTimes(1)
    t.publish({ ...later, subtitles: [] })
    expect(askChoice).toHaveBeenCalledTimes(1)
  })

  it('keeps the current option when the offer is dismissed, and never asks twice', async () => {
    const t = setup()
    await t.load()
    t.video.currentTime = 300
    t.publish(later)
    await vi.waitFor(() => expect(askChoice).toHaveBeenCalledTimes(1))
    t.publish({ ...later, subtitles: [] })
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:en')
    expect(askChoice).toHaveBeenCalledTimes(1)
    expect(t.hls.instances).toHaveLength(1)
  })

  it('is only offered, never forced, while the resume prompt holds the video', async () => {
    writeLocalProgress(52991, 3, 10, 1440)
    const t = setup({ resume: 'ask' })
    await t.load()
    t.video.currentTime = 10
    t.publish(later)
    await vi.waitFor(() => expect(askChoice).toHaveBeenCalledTimes(1))
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:en')
    expect(t.hls.instances).toHaveLength(1)
  })

  it('ignores an answer that arrives after the viewer picked by hand', async () => {
    const t = setup()
    await t.load()
    t.video.currentTime = 300
    let answer: (id: string | null) => void = () => undefined
    vi.mocked(askChoice).mockReturnValue(new Promise((r) => (answer = r)))
    t.publish(later)
    episodeControls.selectLanguage('sub:en')
    await t.switched()
    answer('sub:es')
    await Promise.resolve()
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:en')
  })
})

describe('"Ask me" while playback is pending (S3)', () => {
  const askMe = {
    ...first,
    languages: [subEn, { ...subEn, kind: 'dub' as const }],
  }

  it('waits for polling to end, then asks if still unavailable', async () => {
    const t = setup({ fallback: 'ask', first: askMe })
    await t.load()
    expect(askChoice).not.toHaveBeenCalled()
    t.end()
    await vi.waitFor(() => expect(askChoice).toHaveBeenCalledTimes(1))
  })

  it('never asks when the preferred option arrives meanwhile', async () => {
    const t = setup({ fallback: 'ask', first: askMe })
    await t.load()
    t.publish({ ...later, languages: [subEn, subEs] })
    await t.switched()
    t.end()
    await Promise.resolve()
    expect(askChoice).not.toHaveBeenCalled()
  })
})

describe('complete playback is unchanged (S4)', () => {
  it('asks "Ask me" right after opening and never switches by itself', async () => {
    const askMe = {
      ...first,
      languages: [subEn, { ...subEn, kind: 'dub' as const }],
    }
    const t = setup({ fallback: 'ask', first: askMe, isComplete: true })
    await t.load()
    await vi.waitFor(() => expect(askChoice).toHaveBeenCalledTimes(1))
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:en')
  })

  it('does not move after the poll ended', async () => {
    const t = setup({ isComplete: true })
    await t.load()
    t.publish(later)
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:en')
    expect(t.hls.instances).toHaveLength(1)
  })
})

describe('ordering guards', () => {
  it('a replaced load that ends late does not disable the new one', async () => {
    const t = setup()
    await t.load()
    await t.load()
    expect(t.polls).toHaveLength(2)
    t.polls[0]?.end()
    await Promise.resolve()
    t.video.currentTime = 2
    t.polls[1]?.publish(later)
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:es')
    await t.switched()
  })

  it('does not switch while a switch is in flight, and does once it ended', async () => {
    const t = setup()
    await t.load()
    t.video.currentTime = 2
    patchSession({ isSwitching: true })
    t.publish(later)
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:en')
    expect(t.hls.instances).toHaveLength(1)
    patchSession({ isSwitching: false })
    t.publish({ ...later, subtitles: [] })
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:es')
    await t.switched()
  })
})
