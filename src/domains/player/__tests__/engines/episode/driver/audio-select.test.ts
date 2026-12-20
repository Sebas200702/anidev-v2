import { attachHls } from '@player/engines/episode/driver/hls-attach'
import type {
  HlsConstructorLike,
  HlsInstanceLike,
} from '@player/engines/episode/driver/types'
import { describe, expect, it, vi } from 'vitest'

type Track = { lang?: string; name?: string; default?: boolean }
type Fake = HlsInstanceLike & { emit: (event: string) => void }

const setup = (tracks: Track[], audioLanguage?: string) => {
  const instances: Fake[] = []
  class FakeHls {
    static isSupported = () => true
    static Events = {
      MANIFEST_PARSED: 'manifest',
      LEVEL_SWITCHED: 'level',
      ERROR: 'error',
      AUDIO_TRACKS_UPDATED: 'audio',
    }
    static ErrorTypes = { MEDIA_ERROR: 'media' }
    levels = []
    currentLevel = -1
    audioTracks = tracks
    audioTrack = Math.max(
      0,
      tracks.findIndex((track) => track.default)
    )
    handlers = new Map<string, Array<() => void>>()
    on(event: string, handler: () => void) {
      this.handlers.set(event, [...(this.handlers.get(event) ?? []), handler])
    }
    emit(event: string) {
      for (const handler of this.handlers.get(event) ?? []) handler()
    }
    loadSource = vi.fn()
    attachMedia = vi.fn()
    startLoad = vi.fn()
    recoverMediaError = vi.fn()
    destroy = vi.fn()
    constructor() {
      instances.push(this as never)
    }
  }
  const { instance } = attachHls({
    Hls: FakeHls as unknown as HlsConstructorLike,
    video: {} as HTMLVideoElement,
    source: { url: '/m.m3u8', format: 'hls', audioLanguage },
    startAt: 0,
    onFatal: vi.fn(),
    onLevel: vi.fn(),
    isReady: () => false,
    heights: [],
  })
  const hls = instance as Fake
  const parsed = () => hls.emit('audio')
  return { hls, parsed }
}

describe('hls audio rendition selection', () => {
  it('plays the English rendition of a dub whose default is Japanese', () => {
    const { hls, parsed } = setup(
      [
        { lang: 'jpn', name: 'Japanese', default: true },
        { lang: 'eng', name: 'English' },
      ],
      'en'
    )
    parsed()
    expect(hls.audioTrack).toBe(1)
  })

  it('prefers es-419 for a Latin American dub', () => {
    const { hls, parsed } = setup(
      [
        { lang: 'ja', default: true },
        { lang: 'es-ES', name: 'Spanish' },
        { lang: 'es-419', name: 'Latin America' },
      ],
      'es-419'
    )
    parsed()
    expect(hls.audioTrack).toBe(2)
  })

  it('keeps Japanese for a sub source', () => {
    const { hls, parsed } = setup(
      [{ lang: 'en-US', default: true }, { lang: 'ja-JP' }],
      'ja'
    )
    parsed()
    expect(hls.audioTrack).toBe(1)
  })

  it('skips commentary and falls back to the name without a language', () => {
    const commentary = setup(
      [
        { lang: 'en', name: 'Production Commentary', default: true },
        { lang: 'en', name: 'English' },
      ],
      'en'
    )
    commentary.parsed()
    expect(commentary.hls.audioTrack).toBe(1)
    const named = setup(
      [{ name: 'Japanese', default: true }, { name: 'English' }],
      'en'
    )
    named.parsed()
    expect(named.hls.audioTrack).toBe(1)
  })

  it('leaves a single unlabeled rendition and unmatched languages alone', () => {
    const single = setup([{ name: 'Default', default: true }], 'en')
    single.parsed()
    expect(single.hls.audioTrack).toBe(0)
    const none = setup([{ lang: 'ja', default: true }, { lang: 'fr' }], 'en')
    none.parsed()
    expect(none.hls.audioTrack).toBe(0)
  })

  it('is a no-op for muxed manifests', () => {
    const { hls, parsed } = setup([], 'en')
    expect(() => parsed()).not.toThrow()
    expect(hls.audioTrack).toBe(0)
  })

  it('does not undo a later pick in the audio menu', () => {
    const { hls, parsed } = setup(
      [{ lang: 'ja', default: true }, { lang: 'en' }],
      'en'
    )
    parsed()
    hls.audioTrack = 0
    parsed()
    expect(hls.audioTrack).toBe(0)
  })
})
