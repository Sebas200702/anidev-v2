/**
 * Showcase entries of the music surfaces added with audio/video and karaoke.
 *
 * @module domains/player/showcase/music-entries
 */
import KaraokeSheetShowcase from '@player/components/KaraokeSheet/KaraokeSheetShowcase.astro'
import MusicFullscreenBarShowcase from '@player/components/MusicFullscreenBar/MusicFullscreenBarShowcase.astro'
import PreviewRingShowcase from '@player/components/PreviewButton/PreviewRingShowcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { karaokeSheetFixture, musicFullscreenBarFixture } from '../fixtures'
import { lyricsStageEntry } from './lyrics-stage-entry'

/** Lyric view and music tickets. */
export const musicShowcaseEntries: readonly ShowcaseEntry[] = [
  lyricsStageEntry,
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
      'Control row over the fullscreen music picture (video or lyrics): timeline over a scrim, transport, volume, time │ lyrics, queue, the settings gear, cast and exit. Hides after 3 s without movement.',
    component: MusicFullscreenBarShowcase,
    fixture: musicFullscreenBarFixture,
    controls: [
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
