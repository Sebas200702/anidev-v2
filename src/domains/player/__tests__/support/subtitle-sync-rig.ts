/**
 * An episode context with fake subtitle tracks and files.
 *
 * @module domains/player/__tests__/support/subtitle-sync-rig
 */
import { vi } from 'vitest'
import { subtitlesOf } from '@player/engines/episode/selection'
import { patchSession } from '@player/engines/episode/session'
import { showSubtitles } from '@player/engines/episode/subtitle-sync'
import type { EpisodeContext } from '@player/engines/episode/context'
import type {
  EpisodeSubtitleTrack,
  PlaybackData,
} from '@player/engines/episode/types'
import { hlsSource } from '@player/__tests__/helpers/episode'
import { FakeVideo } from '@player/__tests__/helpers/video'
import { cueStarts, toVtt } from '@player/__tests__/support/cue-lists'

/** A `<track>` whose cues appear when the test loads it. */
export class FakeTrack extends EventTarget {
  dataset: Record<string, string> = {}
  src = ''
  srclang = ''
  label = ''
  kind = ''
  track: { cues: { startTime: number; endTime: number }[] | null } = {
    cues: null,
  }

  load(starts: readonly number[]) {
    this.track.cues = starts.map((at) => ({ startTime: at, endTime: at + 1 }))
    this.dispatchEvent(new Event('load'))
  }

  get startTimes() {
    return (this.track.cues ?? []).map(({ startTime }) => startTime)
  }
}

export const subtitle = (
  id: number,
  provider: string,
  language: string
): EpisodeSubtitleTrack => ({
  id,
  provider,
  language,
  label: language.toUpperCase(),
  url: `/vtt/${provider}.${language}`,
})

/**
 * @param files - Cue starts of each file, by `provider.language`; a missing
 * one answers 404
 */
export const rig = (
  subtitles: EpisodeSubtitleTrack[],
  files: Record<string, readonly number[] | string>,
  provider = 'sun'
) => {
  const elements: FakeTrack[] = []
  const fetchImpl = vi.fn(async (url: string) => {
    const { pathname } = new URL(url, 'http://localhost')
    const file = files[pathname.split('/vtt/').at(-1) as string]
    if (file === undefined) return new Response('', { status: 404 })
    return new Response(typeof file === 'string' ? file : toVtt(file))
  })
  const ctx = {
    video: new FakeVideo(),
    data: { subtitles, languages: [], sources: { sub: [], dub: [] } },
    option: { kind: 'sub', language: 'es', label: 'Español', sources: [] },
    playing: { ...hlsSource, provider },
    controller: new AbortController(),
    watchCues: vi.fn(),
    fetchImpl,
    createTrack: () => {
      const element = new FakeTrack()
      elements.push(element)
      return element
    },
  } as unknown as EpisodeContext
  /** The track element last built for a language. */
  const shown = (language = 'es') =>
    elements.findLast(({ srclang }) => srclang === language) as FakeTrack
  return { ctx, fetchImpl, elements, shown }
}

export const reference = cueStarts(11)

/** The reference as a cut `shift` seconds behind it would time it. */
export const earlierBy = (shift: number) =>
  reference.map((at) => at - shift).filter((at) => at >= 0)

/** `sun` plays and has English only; Spanish comes from `bee`. */
export const tracks = [subtitle(1, 'sun', 'en'), subtitle(2, 'bee', 'es')]

/** Puts the Spanish subtitles on the element, as opening a source does. */
export const show = ({ ctx }: ReturnType<typeof rig>) => {
  const list = subtitlesOf(ctx)
  patchSession({ subtitles: list, subtitleLanguage: 'es' })
  showSubtitles(ctx, list, 'ES')
}

/** Lets the fetches and the alignment finish. */
export const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

/** A media playlist lasting `seconds`. */
const mediaPlaylist = (seconds: number) =>
  `#EXTM3U\n#EXTINF:${seconds - 10},\na.ts\n#EXTINF:10,\nb.ts\n#EXT-X-ENDLIST\n`

/** The playlist files of a provider's source lasting `seconds`. */
export const playlistsOf = (provider: string, seconds: number) => ({
  [`/hls/${provider}/master`]:
    '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=900\nmedia\n',
  [`/hls/${provider}/media`]: mediaPlaylist(seconds),
})

/** Sets the sources of the episode and how long the playing one lasts. */
export const withSources = (
  { ctx }: ReturnType<typeof rig>,
  providers: readonly string[],
  duration = 1449.7,
  format = 'hls'
) => {
  ctx.data = {
    ...(ctx.data as PlaybackData),
    sources: {
      sub: providers.map((provider) => ({
        ...hlsSource,
        id: `1.${provider}.sub`,
        provider,
        format,
        url: `/hls/${provider}/master`,
      })),
      dub: [],
    },
  }
  Object.assign(ctx.video, { duration })
}
