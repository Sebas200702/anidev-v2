/**
 * Unit tests for the HLS / native playback controller and player helpers.
 *
 * @module domains/anime/__tests__/components/episode-player/playback-controller
 */
import { describe, expect, it, vi } from 'vitest'
import {
  applySubtitleSelection,
  attachPlaybackSource,
  extractQualityOptions,
  formatSourceLabel,
  resolveInitialAudio,
  sortSourcesByPriority,
  type HlsConstructorLike,
  type HlsInstanceLike,
  type VideoElementLike,
} from '@anime/components/episode-player/playback-controller'
import type {
  EpisodePlaybackSource,
  EpisodeSubtitleTrack,
} from '@anime/components/episode-player/types'

const hlsSource: EpisodePlaybackSource = {
  id: '101.sun.sub',
  provider: 'sun',
  serverName: 'Kiwi',
  format: 'hls',
  quality: '1080p',
  priority: 10,
  url: '/api/stream/101/9999999999/deadbeef',
}

function createFakeVideo(canPlayHls = '') {
  const video = {
    src: '',
    canPlayType: vi.fn<(mime: string) => string>((mime) =>
      mime === 'application/vnd.apple.mpegurl' ? canPlayHls : ''
    ),
    removeAttribute: vi.fn<(name: string) => void>((name) => {
      if (name === 'src') video.src = ''
    }),
    load: vi.fn<() => void>(),
  }
  return video satisfies VideoElementLike
}

function createMockHlsClass(supported: boolean) {
  const listeners = new Map<string, Array<(...args: unknown[]) => void>>()
  const instance = {
    levels: [] as Array<{ height?: number; bitrate?: number }>,
    currentLevel: -1,
    loadSource: vi.fn<(url: string) => void>(),
    attachMedia: vi.fn<(media: HTMLMediaElement) => void>(),
    destroy: vi.fn<() => void>(),
    startLoad: vi.fn<(startPosition?: number) => void>(),
    recoverMediaError: vi.fn<() => void>(),
    on: vi.fn<(event: string, handler: (...args: unknown[]) => void) => void>(
      (event, handler) => {
        const list = listeners.get(event) ?? []
        list.push(handler)
        listeners.set(event, list)
      }
    ),
    emit(event: string, ...args: unknown[]) {
      for (const handler of listeners.get(event) ?? []) {
        handler(...args)
      }
    },
  } satisfies HlsInstanceLike & {
    emit: (event: string, ...args: unknown[]) => void
  }

  class MockHls {
    static isSupported = vi.fn(() => supported)
    static Events = {
      MANIFEST_PARSED: 'hlsManifestParsed',
      ERROR: 'hlsError',
    }
    static ErrorTypes = {
      NETWORK_ERROR: 'networkError',
      MEDIA_ERROR: 'mediaError',
    }

    constructor() {
      // biome-ignore lint/correctness/noConstructorReturn: test double returns shared mock instance
      return instance as unknown as MockHls
    }
  }

  return {
    MockHls: MockHls as unknown as HlsConstructorLike,
    instance,
  }
}

describe('attachPlaybackSource', () => {
  it('initializes hls.js when supported, loads source, parses levels, switches quality, and cleans up on destroy', () => {
    const video = createFakeVideo()
    const { MockHls, instance } = createMockHlsClass(true)
    const onLevels = vi.fn()
    const onStatus = vi.fn()
    const onFatalError = vi.fn()

    const controller = attachPlaybackSource(
      video,
      hlsSource,
      { onLevels, onStatus, onFatalError },
      MockHls
    )

    expect(instance.loadSource).toHaveBeenCalledWith(hlsSource.url)
    expect(instance.attachMedia).toHaveBeenCalledWith(video)
    expect(onStatus).toHaveBeenCalledWith('loading')

    instance.levels = [{ height: 720 }, { height: 1080 }, { height: 480 }]
    instance.emit('hlsManifestParsed')

    expect(onLevels).toHaveBeenCalledWith([
      { levelIndex: 1, height: 1080, label: '1080p' },
      { levelIndex: 0, height: 720, label: '720p' },
      { levelIndex: 2, height: 480, label: '480p' },
    ])
    expect(onStatus).toHaveBeenCalledWith('ready')

    controller.setQuality(1)
    expect(instance.currentLevel).toBe(1)

    controller.setQuality(-1)
    expect(instance.currentLevel).toBe(-1)

    controller.destroy()
    controller.destroy()
    expect(instance.destroy).toHaveBeenCalledTimes(1)
  })

  it('retries fatal NETWORK_ERROR once before invoking onFatalError for server fallback', () => {
    const video = createFakeVideo()
    const { MockHls, instance } = createMockHlsClass(true)
    const onFatalError = vi.fn()

    attachPlaybackSource(
      video,
      hlsSource,
      { onLevels: vi.fn(), onStatus: vi.fn(), onFatalError },
      MockHls
    )

    // Non-fatal error is ignored
    instance.emit('hlsError', 'hlsError', {
      fatal: false,
      type: 'networkError',
      details: 'fragLoadError',
    })
    expect(instance.startLoad).not.toHaveBeenCalled()
    expect(onFatalError).not.toHaveBeenCalled()

    // First fatal network error attempts startLoad recovery
    instance.emit('hlsError', 'hlsError', {
      fatal: true,
      type: 'networkError',
      details: 'manifestLoadError',
    })
    expect(instance.startLoad).toHaveBeenCalledTimes(1)
    expect(onFatalError).not.toHaveBeenCalled()

    // Second fatal network error destroys instance and triggers fallback
    instance.emit('hlsError', 'hlsError', {
      fatal: true,
      type: 'networkError',
      details: 'manifestLoadError',
    })
    expect(instance.destroy).toHaveBeenCalledTimes(1)
    expect(onFatalError).toHaveBeenCalledWith('network', 'manifestLoadError')
  })

  it('retries fatal MEDIA_ERROR once before invoking onFatalError', () => {
    const video = createFakeVideo()
    const { MockHls, instance } = createMockHlsClass(true)
    const onFatalError = vi.fn()

    attachPlaybackSource(
      video,
      hlsSource,
      { onLevels: vi.fn(), onStatus: vi.fn(), onFatalError },
      MockHls
    )

    instance.emit('hlsError', 'hlsError', {
      fatal: true,
      type: 'mediaError',
      details: 'bufferStalledError',
    })
    expect(instance.recoverMediaError).toHaveBeenCalledTimes(1)
    expect(onFatalError).not.toHaveBeenCalled()

    instance.emit('hlsError', 'hlsError', {
      fatal: true,
      type: 'mediaError',
      details: 'bufferStalledError',
    })
    expect(instance.destroy).toHaveBeenCalledTimes(1)
    expect(onFatalError).toHaveBeenCalledWith('media', 'bufferStalledError')
  })

  it('falls back to native HLS when Hls.isSupported() is false and browser supports Apple HLS', () => {
    const video = createFakeVideo('maybe')
    const { MockHls, instance } = createMockHlsClass(false)
    const onLevels = vi.fn()
    const onStatus = vi.fn()
    const onFatalError = vi.fn()

    const controller = attachPlaybackSource(
      video,
      hlsSource,
      { onLevels, onStatus, onFatalError },
      MockHls
    )

    expect(instance.loadSource).not.toHaveBeenCalled()
    expect(video.canPlayType).toHaveBeenCalledWith(
      'application/vnd.apple.mpegurl'
    )
    expect(video.src).toBe(hlsSource.url)
    expect(onLevels).toHaveBeenCalledWith([])
    expect(onStatus).toHaveBeenCalledWith('ready')
    expect(onFatalError).not.toHaveBeenCalled()

    controller.destroy()
    expect(video.removeAttribute).toHaveBeenCalledWith('src')
    expect(video.load).toHaveBeenCalledTimes(1)
  })

  it('sets video.src directly for mp4 and webm sources without hls.js', () => {
    const video = createFakeVideo()
    const { MockHls, instance } = createMockHlsClass(true)
    const onStatus = vi.fn()

    const mp4Source: EpisodePlaybackSource = {
      ...hlsSource,
      format: 'mp4',
      url: '/api/stream/102/9999999999/cafebabe',
    }

    attachPlaybackSource(
      video,
      mp4Source,
      { onLevels: vi.fn(), onStatus, onFatalError: vi.fn() },
      MockHls
    )

    expect(instance.loadSource).not.toHaveBeenCalled()
    expect(video.src).toBe(mp4Source.url)
    expect(onStatus).toHaveBeenCalledWith('ready')
  })

  it('reports unsupported error when HLS is supported neither by hls.js nor natively', () => {
    const video = createFakeVideo('')
    const { MockHls } = createMockHlsClass(false)
    const onFatalError = vi.fn()

    attachPlaybackSource(
      video,
      hlsSource,
      { onLevels: vi.fn(), onStatus: vi.fn(), onFatalError },
      MockHls
    )

    expect(onFatalError).toHaveBeenCalledWith(
      'unsupported',
      'HLS playback is not supported in this browser'
    )
  })
})

describe('player helpers', () => {
  it('sorts sources ascending by priority and breaks ties by id', () => {
    const sorted = sortSourcesByPriority([
      { ...hlsSource, id: 'c', priority: 20 },
      { ...hlsSource, id: 'b', priority: 10 },
      { ...hlsSource, id: 'a', priority: 10 },
    ])
    expect(sorted.map((s) => s.id)).toEqual(['a', 'b', 'c'])
  })

  it('resolves initial audio group preferring sub, then dub, then null', () => {
    expect(resolveInitialAudio({ sub: [hlsSource], dub: [hlsSource] })).toBe(
      'sub'
    )
    expect(resolveInitialAudio({ sub: [], dub: [hlsSource] })).toBe('dub')
    expect(resolveInitialAudio({ sub: [], dub: [] })).toBeNull()
  })

  it('formats source label with serverName fallback to provider and optional quality', () => {
    expect(formatSourceLabel(hlsSource)).toBe('Kiwi (1080p)')
    expect(
      formatSourceLabel({ ...hlsSource, serverName: null, quality: null })
    ).toBe('sun')
  })

  it('deduplicates and sorts quality options descending by height', () => {
    expect(
      extractQualityOptions([
        { height: 0 },
        { height: 720 },
        { height: 1080 },
        { height: 720 },
      ])
    ).toEqual([
      { levelIndex: 2, height: 1080, label: '1080p' },
      { levelIndex: 1, height: 720, label: '720p' },
    ])
  })

  it('applies subtitle selection to video textTracks', () => {
    const subtitles: EpisodeSubtitleTrack[] = [
      { id: 1, language: 'English', url: '/subs/en.vtt' },
      { id: 2, language: 'Spanish', url: '/subs/es.vtt' },
    ]
    const tracks = [
      { label: 'English', language: 'English', mode: 'disabled' },
      { label: 'Spanish', language: 'Spanish', mode: 'disabled' },
    ]

    applySubtitleSelection(tracks, 2, subtitles)
    expect(tracks.map((t) => t.mode)).toEqual(['disabled', 'showing'])

    applySubtitleSelection(tracks, null, subtitles)
    expect(tracks.map((t) => t.mode)).toEqual(['disabled', 'disabled'])
  })
})
