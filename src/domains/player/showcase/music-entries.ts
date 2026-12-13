/**
 * Showcase entries of the music surfaces added with audio/video and karaoke.
 *
 * @module domains/player/showcase/music-entries
 */
import KaraokeSheetShowcase from '@player/components/KaraokeSheet/KaraokeSheetShowcase.astro'
import LyricsStageShowcase from '@player/components/LyricsStage/LyricsStageShowcase.astro'
import MusicFullscreenBarShowcase from '@player/components/MusicFullscreenBar/MusicFullscreenBarShowcase.astro'
import PreviewRingShowcase from '@player/components/PreviewButton/PreviewRingShowcase.astro'
import MusicExtrasShowcase from '@player/components/MusicExtras/MusicExtrasShowcase.astro'
import MusicTicketsShowcase from '@player/components/MusicTickets/MusicTicketsShowcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import {
  karaokeSheetFixture,
  lyricsStageFixture,
  musicFullscreenBarFixture,
  musicExtrasFixture,
  musicTicketsFixture,
} from '../fixtures'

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
    presets: [
      { label: 'syllable fallback', values: { activeIndex: '1' } },
      { label: 'real word timing + held note', values: { activeIndex: '4' } },
      { label: 'kana + CJK per character', values: { activeIndex: '5' } },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'music-tickets',
    title: 'MusicTickets',
    owner: 'player',
    summary:
      'AUDIO | VIDEO segment plus Version, Quality, Lyrics, Crossfade and Normalize tickets of the docked audio bar.',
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
  {
    slug: 'music-extras',
    title: 'MusicExtras',
    owner: 'player',
    summary:
      'Sleep (Turn off in / At the end of) and A–B loop tickets, the active chips, the 30 s warning and the loop markers over the timeline.',
    component: MusicExtrasShowcase,
    fixture: musicExtrasFixture,
    controls: [
      { name: 'sleepLabel', label: 'Sleep value', kind: 'text' },
      { name: 'sleepText', label: 'Sleep chip', kind: 'text' },
      { name: 'warningSeconds', label: 'Warning (s)', kind: 'number' },
      {
        name: 'loopStep',
        label: 'Loop',
        kind: 'select',
        options: ['off', 'a', 'on'],
      },
      { name: 'loopText', label: 'Loop chip', kind: 'text' },
      { name: 'loopA', label: 'A (s)', kind: 'number' },
      { name: 'loopB', label: 'B (s)', kind: 'number' },
      { name: 'duration', label: 'Duration (s)', kind: 'number' },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'karaoke-sheet',
    title: 'KaraokeSheet',
    owner: 'player',
    summary:
      'Phone karaoke (390 px): close button, language toggles, lyrics first and minimal controls. Opens from the dock fullscreen button below md; a swipe down closes it.',
    component: KaraokeSheetShowcase,
    fixture: karaokeSheetFixture,
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'artist', label: 'Artist', kind: 'text' },
      { name: 'lyrics', label: 'Lyric view', kind: 'json' },
    ],
    stageClass: 'max-w-md',
  },
  {
    slug: 'music-fullscreen-bar',
    title: 'MusicFullscreenBar',
    owner: 'player',
    summary:
      'Control row over the fullscreen music picture (video or lyrics): timeline over a scrim, transport, mute, time, AUDIO | VIDEO and exit. Hides after 3 s without movement.',
    component: MusicFullscreenBarShowcase,
    fixture: musicFullscreenBarFixture,
    controls: [
      {
        name: 'mode',
        label: 'Mode',
        kind: 'select',
        options: ['audio', 'video'],
      },
      { name: 'hasVideo', label: 'Has video', kind: 'boolean' },
      { name: 'isMuted', label: 'Muted', kind: 'boolean' },
      { name: 'isHidden', label: 'Idle (hidden)', kind: 'boolean' },
      { name: 'position', label: 'Position (s)', kind: 'number' },
      { name: 'duration', label: 'Duration (s)', kind: 'number' },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'preview-ring',
    title: 'PreviewRing',
    owner: 'player',
    summary:
      'Small button of a music card: one click previews the track for 30 s (ring progress), another stops it; disabled when the track has none. The preview never enters the queue.',
    component: PreviewRingShowcase,
    fixture: { status: 'playing', progress: 0.4 },
    controls: [
      {
        name: 'status',
        label: 'Status',
        kind: 'select',
        options: ['idle', 'loading', 'playing', 'unavailable', 'error'],
      },
      { name: 'progress', label: 'Progress (0-1)', kind: 'number' },
    ],
  },
]
