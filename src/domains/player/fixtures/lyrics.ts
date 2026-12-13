/**
 * Lyrics and music ticket fixtures.
 *
 * @module domains/player/fixtures/lyrics
 */
import type { LyricsStageViewProps } from '@player/components/LyricsStage'
import type { MusicTicketsProps } from '@player/components/MusicTickets'
import { DEFAULT_LYRICS_STYLE } from '@player/services/lyrics'
import type { LyricLine } from '@player/utils/lyric-timing'

/** Synced sample lines with romaji and a Spanish layer (sample text). */
export const lyricLinesFixture: LyricLine[] = [
  {
    timeMs: 0,
    text: '[Línea anterior · letra de ejemplo]',
    romaji: '[romaji de ejemplo]',
    es: '[traducción de ejemplo]',
  },
  {
    timeMs: 4000,
    text: 'Línea activa de ejemplo con varias palabras',
    romaji: 'romaji de la línea activa',
    es: 'traducción al español de ejemplo',
  },
  {
    timeMs: 9000,
    text: '[Línea siguiente · letra de ejemplo]',
    romaji: '[romaji de ejemplo]',
    es: '[traducción de ejemplo]',
  },
  { timeMs: 13_000, text: '[Línea siguiente 2 · letra de ejemplo]' },
  {
    timeMs: 17_000,
    endMs: 21_900,
    text: 'Sample words with a held note',
    words: [
      { text: 'Sample', startMs: 17_000, endMs: 17_800 },
      { text: 'words', startMs: 17_900, endMs: 18_600 },
      { text: 'with', startMs: 18_700, endMs: 19_100 },
      { text: 'a', startMs: 19_200, endMs: 19_400 },
      { text: 'held', startMs: 19_500, endMs: 21_000 },
      { text: 'note', startMs: 21_000, endMs: 21_900 },
    ],
  },
  { timeMs: 22_000, text: 'きょうの夜空 sample' },
]

/** Props of the lyric view for the showcase, in its `ready` state. */
export const lyricsStageFixture: Pick<
  LyricsStageViewProps,
  | 'status'
  | 'lines'
  | 'isSynced'
  | 'isPending'
  | 'activeIndex'
  | 'layers'
  | 'offsetMs'
  | 'lyricsStyle'
> = {
  status: 'ready',
  lines: lyricLinesFixture,
  isSynced: true,
  isPending: false,
  activeIndex: 1,
  layers: ['original', 'romaji', 'es'],
  offsetMs: 0,
  lyricsStyle: DEFAULT_LYRICS_STYLE,
}

/** Props of the music tickets for the showcase. */
export const musicTicketsFixture: Pick<
  MusicTicketsProps,
  | 'mode'
  | 'isSwitching'
  | 'hasVideo'
  | 'versions'
  | 'version'
  | 'resolutions'
  | 'resolution'
  | 'crossfadeSeconds'
  | 'isLyricsVisible'
  | 'isNormalized'
> = {
  mode: 'audio',
  isSwitching: false,
  hasVideo: true,
  versions: [1, 2, 3],
  version: 1,
  resolutions: ['1080p', '720p'],
  resolution: '720p',
  crossfadeSeconds: 6,
  isLyricsVisible: true,
  isNormalized: false,
}

/** Sleep timer and A-B loop surfaces: a running sleep and a loop. */
export const musicExtrasFixture = {
  sleep: { kind: 'time', endsAt: 0 } as const,
  sleepLabel: '24:10',
  loopStep: 'on' as const,
  loopA: 42,
  loopB: 70,
  duration: 120,
  sleepText: 'Sueño 24:10',
  loopText: 'A 0:42 – B 1:10',
  warningSeconds: undefined as number | undefined,
}

/** Phone karaoke sheet: track header, controls state and the lyric view. */
export const karaokeSheetFixture = {
  title: 'Anytime Anywhere',
  artist: 'milet',
  status: 'playing' as const,
  position: 28,
  duration: 89,
  positionLabel: '0:28',
  durationLabel: '1:29',
  lyrics: lyricsStageFixture,
}

/** Fullscreen music bar. */
export const musicFullscreenBarFixture = {
  status: 'playing' as const,
  position: 28,
  duration: 89,
  positionLabel: '0:28',
  durationLabel: '1:29',
  mode: 'video' as const,
  hasVideo: true,
  isSwitching: false,
  isMuted: false,
  isHidden: false,
}
