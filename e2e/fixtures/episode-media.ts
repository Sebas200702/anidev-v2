/**
 * Route mocks and media for the episode player specs.
 *
 * @module e2e/fixtures/episode-media
 * @remarks
 * The playback endpoint, the stream and the skip times are answered by route
 * mocks, so the specs never depend on a provider. Sources are direct files (a
 * silent wav the `<video>` element can play); `playbackBody` builds the
 * payload with whichever languages a spec needs.
 */
import type { Page } from '@playwright/test'

/** Signed-looking stream URL of a mock source. */
/** Composite source ref (`{episodeId}.{provider}.{audio}`) of a mock source. */
export const sourceRef = (id: number, audio: 'sub' | 'dub' = 'sub') =>
  `${id}.e2e.${audio}`

export const signedUrl = (id: number, audio: 'sub' | 'dub' = 'sub') =>
  `/api/stream/${sourceRef(id, audio)}/9999999999/${'a'.repeat(64)}`

/** 8-bit mono silence (one minute unless told otherwise). */
export const silentWav = (seconds = 60) => {
  const rate = 4000
  const data = Buffer.alloc(rate * seconds, 128)
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + data.length, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(1, 22)
  header.writeUInt32LE(rate, 24)
  header.writeUInt32LE(rate, 28)
  header.writeUInt16LE(1, 32)
  header.writeUInt16LE(8, 34)
  header.write('data', 36)
  header.writeUInt32LE(data.length, 40)
  return Buffer.concat([header, data])
}

/** A playable direct-file source. */
export const mockSource = (
  id: number,
  extra: Record<string, unknown> = {}
) => ({
  id: sourceRef(id, extra.audioLanguage ? 'dub' : 'sub'),
  provider: 'e2e',
  serverName: null,
  format: 'mp4',
  quality: '720p',
  priority: id,
  url: signedUrl(id, extra.audioLanguage ? 'dub' : 'sub'),
  ...extra,
})

/** Playback with a Spanish sub only (the default of the episode specs). */
export const subOnlyPlayback = {
  data: {
    pending: false,
    playback: {
      sub: [mockSource(101)],
      dub: [],
      subtitles: [],
      languages: [
        {
          kind: 'sub',
          language: 'es',
          label: 'Español',
          sources: [sourceRef(101)],
        },
      ],
    },
  },
}

/** Playback with a Spanish sub, an English sub and an English dub. */
export const multiLanguagePlayback = {
  data: {
    pending: false,
    playback: {
      sub: [mockSource(101)],
      dub: [mockSource(102, { audioLanguage: 'en' })],
      subtitles: [],
      languages: [
        {
          kind: 'sub',
          language: 'es',
          label: 'Español',
          sources: [sourceRef(101)],
        },
        {
          kind: 'sub',
          language: 'en',
          label: 'English',
          sources: [sourceRef(101)],
        },
        {
          kind: 'dub',
          language: 'en',
          label: 'English',
          sources: [sourceRef(102, 'dub')],
        },
      ],
    },
  },
}

/** Tweaks of the mocked media server. */
export interface MockMediaOptions {
  /** Waits this long before answering each stream request. */
  delayMs?: number
  /** Length of the silent file. */
  seconds?: number
  /**
   * Largest range answered at once. Small chunks keep the browser from
   * buffering the whole file, so a seek past what it holds has to wait.
   */
  chunkBytes?: number
}

/** Answers the playback, skip-times and stream routes of the episode page. */
export const mockEpisodeApi = async (
  page: Page,
  playback: object,
  { delayMs = 0, seconds, chunkBytes }: MockMediaOptions = {}
) => {
  const wav = silentWav(seconds)
  await page.route('**/api/anime/*/episodes/*/playback', (route) =>
    route.fulfill({ json: playback })
  )
  await page.route('**/api/anime/*/episodes/*/skip-times*', (route) =>
    route.fulfill({ json: { data: { segments: [] } } })
  )
  // Like a real media server: ranges are honoured, so seeking works.
  await page.route('**/api/stream/**', async (route) => {
    if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs))
    const range = /bytes=(\d+)-(\d*)/.exec(
      route.request().headers().range ?? ''
    )
    const start = range ? Number(range[1]) : 0
    const asked = range?.[2] ? Number(range[2]) : wav.length - 1
    const end = chunkBytes
      ? Math.min(asked, start + chunkBytes - 1, wav.length - 1)
      : asked
    return route.fulfill({
      status: range ? 206 : 200,
      contentType: 'audio/wav',
      headers: {
        'accept-ranges': 'bytes',
        'content-range': `bytes ${start}-${end}/${wav.length}`,
      },
      body: wav.subarray(start, end + 1),
    })
  })
}
