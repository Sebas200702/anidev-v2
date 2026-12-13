/**
 * Showcase entries of the music surfaces added with audio/video and karaoke.
 *
 * @module domains/player/showcase/music-entries
 */
import LyricsStageShowcase from '@player/components/LyricsStage/LyricsStageShowcase.astro'
import MusicTicketsShowcase from '@player/components/MusicTickets/MusicTicketsShowcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { lyricsStageFixture, musicTicketsFixture } from '../fixtures'

/** Lyric view and music tickets. */
export const musicShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'lyrics-stage',
    title: 'LyricsStage',
    owner: 'player',
    summary:
      'Lyric-first face of the audio dock: language toggles, timing offset, synced line with per-word fill, plain text, aligning note, empty and error states.',
    component: LyricsStageShowcase,
    fixture: lyricsStageFixture,
    controls: [
      {
        name: 'status',
        label: 'Status',
        kind: 'select',
        options: ['ready', 'loading', 'empty', 'error'],
      },
      { name: 'isSynced', label: 'Synced', kind: 'boolean' },
      { name: 'isPending', label: 'Aligning', kind: 'boolean' },
      { name: 'activeIndex', label: 'Active line', kind: 'number' },
      { name: 'offsetMs', label: 'Offset (ms)', kind: 'number' },
      { name: 'isFullscreen', label: 'Fullscreen size', kind: 'boolean' },
      { name: 'layers', label: 'Layers', kind: 'json' },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'music-tickets',
    title: 'MusicTickets',
    owner: 'player',
    summary:
      'AUDIO | VIDEO segment plus Versión, Calidad, Letra, Fundido and Normalizar tickets of the docked audio bar.',
    component: MusicTicketsShowcase,
    fixture: musicTicketsFixture,
    controls: [
      {
        name: 'mode',
        label: 'Mode',
        kind: 'select',
        options: ['audio', 'video'],
      },
      { name: 'hasVideo', label: 'Has video', kind: 'boolean' },
      { name: 'isSwitching', label: 'Switching', kind: 'boolean' },
      { name: 'versions', label: 'Versions', kind: 'json' },
      { name: 'version', label: 'Version', kind: 'number' },
      { name: 'resolutions', label: 'Resolutions', kind: 'json' },
      { name: 'resolution', label: 'Resolution', kind: 'text' },
      { name: 'crossfadeSeconds', label: 'Crossfade (s)', kind: 'number' },
      { name: 'isLyricsVisible', label: 'Lyrics on', kind: 'boolean' },
      { name: 'isNormalized', label: 'Normalised', kind: 'boolean' },
    ],
    stageClass: 'max-w-3xl',
  },
]
