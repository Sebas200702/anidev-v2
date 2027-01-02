import type { TvQueue, TvQueueItem } from '@player/cast/protocol'
import { createSolo, openTvItem } from '@player/cast/tv-solo'
import { PATIENCE_MS } from '@player/cast/tv-solo/patience'
import type { ReceiverMedia } from '@player/cast/types'
import type { PlaybackData } from '@player/engines/episode/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const episode = (number: number): TvQueueItem => ({
  uid: `e${number}`,
  title: `Episode ${number}`,
  subtitle: 'Frieren',
  media: { kind: 'episode', malId: 52991, number },
})
const queueOf = (change: Partial<TvQueue> = {}): TvQueue => ({
  uid: 'e1',
  items: [episode(1), episode(2), episode(3)],
  isLoop: false,
  chain: 1,
  stillAfter: 0,
  choice: { isSubtitleOff: false, audio: 'sub', tags: ['es'] },
  chips: [],
  ...change,
})
const media = (url: string) => ({ contentUrl: url }) as ReceiverMedia
const flush = async () => {
  for (let turn = 0; turn < 20; turn += 1) await Promise.resolve()
}

const setup = (queue = queueOf()) => {
  let isAlone = true
  let position = 300
  const broken = new Set<string>()
  const played: [string, number][] = []
  const moved: string[] = []
  const onStuck = vi.fn()
  const onUnable = vi.fn()
  const solo = createSolo({
    isAlone: () => isAlone,
    open: async ({ uid }) =>
      broken.has(uid) ? [] : [media(uid), media(`${uid}-other`)],
    play: ({ contentUrl, startAt }) => played.push([contentUrl, startAt]),
    position: () => position,
    onStuck,
    onUnable,
    tellMoved: (uid) => moved.push(uid),
  })
  solo.setQueue(queue)
  solo.taken()
  const say = async (type: string, to?: string) => {
    solo.hear({ type, to })
    await flush()
  }
  const connect = (isOn: boolean) => {
    isAlone = !isOn
  }
  const at = (seconds: number) => {
    position = seconds
  }
  return { at, solo, say, connect, broken, played, moved, onStuck, onUnable }
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

describe('the TV without a sender', () => {
  it('goes through the queue it was left with, to its end', async () => {
    const tv = setup()
    await tv.say('ended')
    await tv.say('ended')
    await tv.say('ended')

    expect(tv.played).toEqual([
      ['e2', 0],
      ['e3', 0],
    ])
    expect(tv.solo.next()).toBeUndefined()
  })

  it('starts the list over when it repeats', async () => {
    const tv = setup(queueOf({ uid: 'e3', isLoop: true }))
    await tv.say('ended')

    expect(tv.played).toEqual([['e1', 0]])
  })

  it('waits for OK where the viewer wants to be asked', async () => {
    const tv = setup(
      queueOf({ items: [episode(1), { ...episode(2), ask: 'order' }] })
    )
    expect(tv.solo.next()?.ask).toBe('order')
    await tv.say('ended')
    expect(tv.played).toEqual([])
    await tv.say('next')
    expect(tv.played).toEqual([['e2', 0]])
  })

  it('still asks whether anybody is watching', async () => {
    const tv = setup(queueOf({ stillAfter: 2 }))
    await tv.say('ended')
    await tv.say('ended')
    expect(tv.played).toEqual([['e2', 0]])
    expect(tv.solo.next()?.ask).toBe('still')

    await tv.say('next')
    expect(tv.played.at(-1)).toEqual(['e3', 0])
  })

  it('skips what it cannot open, and says so when nothing is left', async () => {
    const tv = setup()
    tv.broken.add('e2')
    await tv.say('ended')
    expect(tv.played).toEqual([['e3', 0]])

    const stuck = setup()
    stuck.broken.add('e2').add('e3')
    await stuck.say('ended')
    expect(stuck.onStuck).toHaveBeenCalledOnce()
  })

  it('goes on with another source where the last one failed', async () => {
    const tv = setup()
    await tv.say('next')

    expect(tv.solo.failed()).toBe(true)
    expect(tv.played.at(-1)).toEqual(['e2-other', 300])
    expect(tv.solo.failed()).toBe(false)
  })

  it('passes over an item that never plays, but not for ever', async () => {
    const tv = setup(queueOf({ isLoop: true }))
    await tv.say('next')
    tv.at(0)
    const outcomes: boolean[] = []
    for (let time = 0; time < 6; time += 1) {
      outcomes.push(tv.solo.failed())
      await flush()
    }

    expect(tv.played.map(([url]) => url)).toContain('e3')
    expect(outcomes.at(-1)).toBe(false)
  })

  it('opens its own source when the link of the sender fails', async () => {
    const tv = setup()
    expect(tv.solo.failed()).toBe(true)
    await flush()

    expect(tv.played).toEqual([['e1', 300]])
  })

  it('cannot turn the pages of a chapter', async () => {
    const tv = setup(queueOf({ uid: 'manga', items: [] }))
    await tv.say('page', 'next')

    expect(tv.onUnable).toHaveBeenCalledOnce()
  })
})

describe('the TV with a sender', () => {
  it('leaves it to the sender, and goes on when it never answers', async () => {
    const tv = setup()
    tv.connect(true)
    await tv.say('ended')
    vi.advanceTimersByTime(PATIENCE_MS - 1)
    await flush()
    expect(tv.played).toEqual([])

    vi.advanceTimersByTime(1)
    await flush()
    expect(tv.played).toEqual([['e2', 0]])
    expect(tv.moved).toEqual(['e2'])
  })

  it('does nothing once the sender loaded the next one', async () => {
    const tv = setup()
    tv.connect(true)
    await tv.say('ended')
    tv.solo.setQueue(queueOf({ uid: 'e2', items: [episode(2), episode(3)] }))
    tv.solo.taken()
    vi.advanceTimersByTime(PATIENCE_MS * 2)
    await flush()

    expect(tv.played).toEqual([])
    expect(tv.solo.next()?.title).toBe('Episode 3')
  })

  it('goes on at once if it leaves while being waited for', async () => {
    const tv = setup()
    tv.connect(true)
    await tv.say('ended')
    tv.connect(false)
    tv.solo.left()
    await flush()

    expect(tv.played).toEqual([['e2', 0]])
  })

  it('opens the new one if the sender left before loading it', async () => {
    const tv = setup()
    tv.solo.setQueue(queueOf({ uid: 'e2', items: [episode(2), episode(3)] }))
    await tv.say('ended')

    expect(tv.played).toEqual([['e2', 0]])
  })

  it('tells a sender that comes back what plays, until it leads', async () => {
    const tv = setup()
    await tv.say('ended')
    tv.connect(true)
    tv.solo.joined()
    expect(tv.moved).toEqual(['e2', 'e2'])

    tv.solo.setQueue(queueOf({ uid: 'e2', items: [episode(2), episode(3)] }))
    tv.solo.joined()
    expect(tv.moved).toHaveLength(2)
  })
})

describe('openTvItem', () => {
  const source = (id: string, provider: string, audioLanguage = 'ja') => ({
    id,
    provider,
    serverName: null,
    format: 'hls',
    quality: null,
    priority: 0,
    url: `/api/stream/${id}`,
    audioLanguage,
  })
  const early: PlaybackData = {
    sources: { sub: [source('a', 'one')], dub: [] },
    subtitles: [
      { id: 1, provider: 'one', language: 'es', label: 'Español', url: '/s1' },
    ],
    languages: [
      { kind: 'sub', language: 'es', label: 'Español', sources: ['a'] },
    ],
  }
  const late: PlaybackData = {
    ...early,
    sources: { ...early.sources, dub: [source('d', 'two', 'es-419')] },
    languages: [
      ...early.languages,
      { kind: 'dub', language: 'es-419', label: 'Latino', sources: ['d'] },
    ],
  }
  const openWith = (
    choice: Partial<TvQueue['choice']>,
    answers: PlaybackData[]
  ) => {
    const { choice: base } = queueOf()
    return openTvItem(episode(2), queueOf({ choice: { ...base, ...choice } }), {
      origin: 'https://anidev.app',
      signal: new AbortController().signal,
      poll: async ({ onData, signal }) => {
        for (const answer of answers) if (!signal.aborted) onData(answer)
      },
    })
  }

  it('opens the episode with the subtitles and quality of the viewer', async () => {
    const [found] = await openWith(
      { kind: 'sub', language: 'es', height: 720 },
      [early]
    )

    expect(found).toMatchObject({
      contentUrl: 'https://anidev.app/api/stream/a?height=720&audio=ja',
      contentType: 'application/x-mpegURL',
      tv: { malId: 52991, number: 2 },
      activeTextLanguage: 'es',
      textTracks: [{ url: 'https://anidev.app/s1' }],
    })
  })

  it('waits for the dub the viewer was on', async () => {
    const choice = { kind: 'dub', language: 'es-419' } as const
    const [found] = await openWith(choice, [early, late])
    expect(found?.contentUrl).toContain('/api/stream/d?')

    const [other] = await openWith(choice, [early])
    expect(other?.contentUrl).toContain('/api/stream/a?')
  })

  it('has nothing when no source answers', async () => {
    await expect(openWith({}, [])).resolves.toEqual([])
  })

  it('opens a video song, with its audio in case there is no video', async () => {
    const song: TvQueueItem = {
      uid: 's',
      title: 'Yuusha',
      media: { kind: 'music', musicId: 7, version: 2, isVideo: true },
    }
    const found = await openTvItem(song, queueOf(), {
      origin: 'https://anidev.app',
      signal: new AbortController().signal,
    })

    expect(found.map(({ contentUrl }) => contentUrl)).toEqual([
      'https://anidev.app/media/music/7/video?version=2',
      'https://anidev.app/media/music/7/audio?version=2',
    ])
  })
})
