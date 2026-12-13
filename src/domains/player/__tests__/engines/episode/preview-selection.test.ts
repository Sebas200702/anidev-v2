/**
 * Unit tests for the timeline preview selection (E10): storyboard parsing,
 * the frame at a time, the source choice and the throttled video seek.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  choosePreviewSource,
  loadPreviewSource,
  watchDataSaver,
  createSeekThrottle,
  parseStoryboardVtt,
  pickPreview,
} from '@player/engines/episode/previews'

const VTT = `WEBVTT

00:00:00.000 --> 00:00:05.000
sprite.jpg#xywh=0,0,160,90

00:00:05.000 --> 00:00:10.000
sprite.jpg#xywh=160,0,160,90

00:00:10.000 --> 00:00:15.500
/abs/other.jpg#xywh=0,90,160,90
`

describe('parseStoryboardVtt', () => {
  const cues = parseStoryboardVtt(VTT, 'https://cdn.test/ep/board.vtt')

  it('reads the time ranges and the sprite rectangle', () => {
    expect(cues).toHaveLength(3)
    expect(cues[1]).toEqual({
      start: 5,
      end: 10,
      url: 'https://cdn.test/ep/sprite.jpg',
      x: 160,
      y: 0,
      width: 160,
      height: 90,
    })
  })

  it('resolves absolute paths against the file and keeps fractions', () => {
    expect(cues[2]?.url).toBe('https://cdn.test/abs/other.jpg')
    expect(cues[2]?.end).toBe(15.5)
  })

  it('skips blocks that are not frames', () => {
    expect(
      parseStoryboardVtt('WEBVTT\n\nNOTE x\n\n', 'https://a/b.vtt')
    ).toEqual([])
    expect(
      parseStoryboardVtt(
        'WEBVTT\n\n00:00:00.000 --> 00:00:05.000\nplain.jpg\n',
        'https://a/b.vtt'
      )
    ).toEqual([])
  })
})

describe('pickPreview', () => {
  const cues = parseStoryboardVtt(VTT, 'https://cdn.test/ep/board.vtt')

  it('finds the frame that covers the time', () => {
    expect(pickPreview(cues, 0)?.x).toBe(0)
    expect(pickPreview(cues, 4.99)?.x).toBe(0)
    expect(pickPreview(cues, 5)?.x).toBe(160)
    expect(pickPreview(cues, 12)?.y).toBe(90)
  })

  it('clamps to the first and last frame and handles no frames', () => {
    expect(pickPreview(cues, -3)?.start).toBe(0)
    expect(pickPreview(cues, 999)?.start).toBe(10)
    expect(pickPreview([], 3)).toBeUndefined()
  })
})

describe('choosePreviewSource', () => {
  const video = { url: 'https://v/x.m3u8', format: 'hls' }
  const cues = parseStoryboardVtt(VTT, 'https://cdn.test/ep/board.vtt')

  it('prefers the storyboard, then the video, then nothing', () => {
    expect(choosePreviewSource({ cues, video })).toEqual({
      kind: 'storyboard',
      cues,
    })
    expect(choosePreviewSource({ cues: [], video })).toEqual({
      kind: 'video',
      video,
    })
    expect(choosePreviewSource({ cues: [] })).toEqual({ kind: 'none' })
  })

  it('never opens a second video on a data saver', () => {
    expect(choosePreviewSource({ cues: [], video, isDataSaver: true })).toEqual(
      { kind: 'none' }
    )
    expect(choosePreviewSource({ cues, video, isDataSaver: true }).kind).toBe(
      'storyboard'
    )
  })
})

describe('createSeekThrottle', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('applies the first value at once and only the last one per window', () => {
    const apply = vi.fn()
    const seek = createSeekThrottle(apply, 100)
    seek(1)
    seek(2)
    seek(3)
    expect(apply).toHaveBeenCalledTimes(1)
    expect(apply).toHaveBeenLastCalledWith(1)
    vi.advanceTimersByTime(100)
    expect(apply).toHaveBeenCalledTimes(2)
    expect(apply).toHaveBeenLastCalledWith(3)
  })

  it('cancels a pending value', () => {
    const apply = vi.fn()
    const seek = createSeekThrottle(apply, 100)
    seek(1)
    seek(2)
    seek.cancel()
    vi.advanceTimersByTime(500)
    expect(apply).toHaveBeenCalledTimes(1)
  })
})

describe('loadPreviewSource', () => {
  const source = {
    id: '1.p.sub',
    provider: 'p',
    serverName: null,
    format: 'hls',
    quality: null,
    priority: 1,
    url: 'https://v/x.m3u8',
  }
  const signal = new AbortController().signal

  it('reads the storyboard of the playing source', async () => {
    const fetchImpl = vi.fn(async () => new Response(VTT)) as never
    const result = await loadPreviewSource(
      { ...source, thumbnailsUrl: 'https://cdn.test/ep/board.vtt' },
      signal,
      { fetchImpl }
    )
    expect(result.kind).toBe('storyboard')
  })

  it('falls back to the video when the storyboard fails or is missing', async () => {
    const failing = vi.fn(
      async () => new Response('no', { status: 404 })
    ) as never
    const withBoard = await loadPreviewSource(
      { ...source, thumbnailsUrl: 'https://cdn.test/x.vtt' },
      signal,
      { fetchImpl: failing }
    )
    expect(withBoard.kind).toBe('video')
    expect((await loadPreviewSource(source, signal)).kind).toBe('video')
    expect((await loadPreviewSource(undefined, signal)).kind).toBe('none')
  })

  it('requests nothing when the browser asks to save data', async () => {
    const fetchImpl = vi.fn()
    const result = await loadPreviewSource(
      { ...source, thumbnailsUrl: 'https://cdn.test/x.vtt' },
      signal,
      { fetchImpl: fetchImpl as never, isDataSaver: true }
    )
    expect(result.kind).toBe('none')
    expect(fetchImpl).not.toHaveBeenCalled()
  })
})

describe('watchDataSaver', () => {
  it('calls back on the connection change event until stopped', () => {
    const connection = new EventTarget()
    vi.stubGlobal('navigator', { connection })
    const onChange = vi.fn()
    const stop = watchDataSaver(onChange)
    connection.dispatchEvent(new Event('change'))
    stop()
    connection.dispatchEvent(new Event('change'))
    expect(onChange).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })
})
