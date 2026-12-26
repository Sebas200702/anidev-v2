/**
 * Showcase entries of the music surfaces added with audio/video and karaoke.
 *
 * @module domains/player/showcase/music-entries
 */
import SongThemesLead from '@music/components/song-themes-lead/song-themes-lead.astro'
import KaraokeSheetShowcase from '@player/components/KaraokeSheet/karaoke-sheet-showcase.astro'
import MusicFullscreenBarShowcase from '@player/components/MusicFullscreenBar/music-fullscreen-bar-showcase.astro'
import PreviewRingShowcase from '@player/components/PreviewButton/preview-ring-showcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import {
  karaokeSheetFixture,
  musicFullscreenBarFixture,
} from '@player/fixtures'
import { lyricsStageEntry } from './lyrics-stage-entry'
import {
  textControl,
  numberControl,
  jsonControl,
  booleanControl,
  selectControl,
} from './controls'

/** Lyric view and music tickets. */
export const musicShowcaseEntries: readonly ShowcaseEntry[] = [
  lyricsStageEntry,
  {
    slug: 'song-themes-lead',
    title: 'SongThemesLead',
    owner: 'music',
    summary:
      "Names the anime of a song page's openings and endings, with its poster and View anime.",
    component: SongThemesLead,
    fixture: {
      title: 'Sousou no Frieren',
      href: '/anime/52991/sousou-no-frieren',
      imageUrl: '/media/anime/52991/poster?size=small',
      summary: '2 openings · 2 endings',
    },
    controls: [
      textControl('title', 'Anime title'),
      textControl('imageUrl', 'Poster URL'),
      textControl('summary', 'Summary'),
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
      textControl('title', 'Title'),
      textControl('artist', 'Artist'),
      jsonControl('lyrics', 'Lyric view'),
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
      booleanControl('isMuted', 'Muted'),
      booleanControl('isVideo', 'Video shown'),
      booleanControl('hasVideo', 'Has video'),
      booleanControl('isSwitching', 'Switching'),
      booleanControl('isBusy', 'Buffering'),
      booleanControl('isHidden', 'Idle (hidden)'),
      numberControl('position', 'Position (s)'),
      numberControl('duration', 'Duration (s)'),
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
      selectControl('status', 'Status', [
        'idle',
        'loading',
        'playing',
        'unavailable',
        'error',
      ]),
      numberControl('progress', 'Progress (0-1)'),
    ],
  },
]
