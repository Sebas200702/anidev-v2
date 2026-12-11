// @vitest-environment happy-dom
/**
 * Unit tests for the pending-playback polling hook.
 *
 * @module domains/anime/__tests__/components/videojs-episode-player/use-playback-hydration
 */
import { createElement } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  PLAYBACK_POLL_DELAYS_MS,
  type PlaybackHydration,
  usePlaybackHydration,
} from '@anime/components/videojs-episode-player/use-playback-hydration'

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const source = (id: number) => ({
  id,
  provider: 'p',
  serverName: null,
  format: 'hls',
  quality: null,
  priority: id,
  url: `/s/${id}`,
})
const empty = { sources: { sub: [], dub: [] }, subtitles: [], languages: [] }
const subtitle = (id: number, url = `/t/${id}`) => ({
  id,
  language: 'es',
  label: 'ES',
  url,
})
const body = (
  ids: number[],
  pending: boolean,
  options: { sign?: string; subtitleIds?: number[] } = {}
) => ({
  data: {
    playback: {
      sub: ids.map((id) => ({
        ...source(id),
        url: `/s/${id}${options.sign ?? ''}`,
      })),
      dub: [],
      subtitles: (options.subtitleIds ?? []).map((id) =>
        subtitle(id, `/t/${id}${options.sign ?? ''}`)
      ),
      languages: [{ kind: 'sub', language: 'es', label: 'Sub', sources: ids }],
    },
    pending,
  },
  status: 200,
})
const ok = (json: unknown) => ({ ok: true, json: async () => json })

let root: Root
let latest: PlaybackHydration
const fetchMock = vi.fn()

const Probe = (props: { pending?: boolean; url?: string }) => {
  latest = usePlaybackHydration({
    initial: empty,
    pending: props.pending,
    playbackUrl: props.url,
  })
  return null
}
const mount = (props: { pending?: boolean; url?: string }) =>
  act(async () => {
    root.render(createElement(Probe, props))
  })
const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

beforeEach(() => {
  vi.useFakeTimers()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  root = createRoot(document.createElement('div'))
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('usePlaybackHydration', () => {
  it('never fetches when not pending', async () => {
    await mount({ pending: false, url: '/p' })
    await advance(60_000)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(latest.isHydrating).toBe(false)
  })

  it('never fetches without a url', async () => {
    await mount({ pending: true })
    await advance(60_000)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('polls with the configured delays and stops when delays run out', async () => {
    fetchMock.mockResolvedValue(ok(body([1], true)))
    await mount({ pending: true, url: '/p' })
    let elapsed = 0
    for (const [index, delay] of PLAYBACK_POLL_DELAYS_MS.entries()) {
      await advance(delay - 1)
      expect(fetchMock).toHaveBeenCalledTimes(index)
      await advance(1)
      expect(fetchMock).toHaveBeenCalledTimes(index + 1)
      elapsed += delay
    }
    await advance(60_000)
    expect(fetchMock).toHaveBeenCalledTimes(PLAYBACK_POLL_DELAYS_MS.length)
    expect(elapsed).toBe(20_000)
    expect(latest.isHydrating).toBe(false)
    expect(latest.sources.sub.map(({ id }) => id)).toEqual([1])
  })

  it('replaces the data and stops on pending:false', async () => {
    fetchMock
      .mockResolvedValueOnce(ok(body([1], true)))
      .mockResolvedValueOnce(ok(body([2, 1], false)))
    await mount({ pending: true, url: '/p' })
    await advance(1000)
    expect(latest.sources.sub.map(({ id }) => id)).toEqual([1])
    expect(latest.isHydrating).toBe(true)
    await advance(2000)
    expect(latest.sources.sub.map(({ id }) => id)).toEqual([2, 1])
    expect(latest.languages).toHaveLength(1)
    expect(latest.isHydrating).toBe(false)
    await advance(60_000)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('skips to the next delay on network, status and shape errors', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValueOnce({ ok: false, json: async () => ({}) })
      .mockResolvedValueOnce(ok({ data: { nope: true } }))
      .mockResolvedValueOnce(ok(body([3], false)))
    await mount({ pending: true, url: '/p' })
    await advance(1000 + 2000 + 3000 + 4000)
    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(latest.sources.sub.map(({ id }) => id)).toEqual([3])
  })

  it('aborts the in-flight request and the timer on unmount', async () => {
    let signal: AbortSignal | undefined
    fetchMock.mockImplementation((_url: string, init: RequestInit) => {
      signal = init.signal ?? undefined
      return new Promise(() => {})
    })
    await mount({ pending: true, url: '/p' })
    await advance(1000)
    expect(signal?.aborted).toBe(false)
    await act(async () => root.unmount())
    expect(signal?.aborted).toBe(true)
    root = createRoot(document.createElement('div'))
  })

  it('clears the pending timer on unmount', async () => {
    await mount({ pending: true, url: '/p' })
    await act(async () => root.unmount())
    await advance(60_000)
    expect(fetchMock).not.toHaveBeenCalled()
    root = createRoot(document.createElement('div'))
  })

  it('keeps the held source object when a poll only re-signs its url', async () => {
    fetchMock
      .mockResolvedValueOnce(ok(body([1], true)))
      .mockResolvedValueOnce(ok(body([1], true, { sign: '?sig=2' })))
    await mount({ pending: true, url: '/p' })
    await advance(1000)
    const held = latest.sources.sub[0]
    expect(held.url).toBe('/s/1')
    await advance(2000)
    expect(latest.sources.sub[0]).toBe(held)
    expect(latest.sources.sub[0].url).toBe('/s/1')
  })

  it('appends new ids in server order and keeps held ones', async () => {
    fetchMock
      .mockResolvedValueOnce(ok(body([1], true)))
      .mockResolvedValueOnce(ok(body([2, 1], true, { sign: '?sig=2' })))
    await mount({ pending: true, url: '/p' })
    await advance(1000)
    const held = latest.sources.sub[0]
    await advance(2000)
    expect(latest.sources.sub.map(({ id }) => id)).toEqual([2, 1])
    expect(latest.sources.sub[1]).toBe(held)
    expect(latest.sources.sub[0].url).toBe('/s/2?sig=2')
  })

  it('keeps held subtitles by id and adds new ones', async () => {
    fetchMock
      .mockResolvedValueOnce(ok(body([1], true, { subtitleIds: [7] })))
      .mockResolvedValueOnce(
        ok(body([1], true, { sign: '?sig=2', subtitleIds: [7, 8] }))
      )
    await mount({ pending: true, url: '/p' })
    await advance(1000)
    const held = latest.subtitles[0]
    await advance(2000)
    expect(latest.subtitles.map(({ id }) => id)).toEqual([7, 8])
    expect(latest.subtitles[0]).toBe(held)
    expect(latest.subtitles[0].url).toBe('/t/7')
    expect(latest.subtitles[1].url).toBe('/t/8?sig=2')
  })

  it('does not re-render when a poll brings nothing new', async () => {
    fetchMock.mockResolvedValue(ok(body([1], true)))
    await mount({ pending: true, url: '/p' })
    await advance(1000)
    const before = latest.sources
    await advance(2000)
    expect(latest.sources).toBe(before)
  })
})
