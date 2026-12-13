/**
 * Showcase entries of the trailer surfaces.
 *
 * @module domains/player/showcase/trailer-entries
 * @remarks
 * The trailer dock is the real `PlayerDock`: pressing play there is the only
 * moment anything is requested from YouTube. The rest render the
 * presentational views with fixture data.
 */
import PlayerDock from '@player/components/PlayerDock/PlayerDock.astro'
import TrailerDockBarShowcase from '@player/components/TrailerDockBar/TrailerDockBarShowcase.astro'
import TrailerFullscreenBarShowcase from '@player/components/TrailerFullscreenBar/TrailerFullscreenBarShowcase.astro'
import TrailerLinkPanelShowcase from '@player/components/TrailerLinkPanel/TrailerLinkPanelShowcase.astro'
import TrailerStageShowcase from '@player/components/TrailerStage/TrailerStageShowcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { trailerItemFixture } from '../fixtures'

const statusControl = {
  name: 'status',
  label: 'Status',
  kind: 'select',
  options: ['playing', 'paused', 'loading', 'error'],
} as const

/** Trailer dock, bar, stage and link field. */
export const trailerShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'trailer-dock',
    title: 'PlayerDock · trailer',
    owner: 'player',
    summary:
      'Dock of a YouTube trailer: poster facade, docked bar and link field. Nothing reaches YouTube until you press play.',
    component: PlayerDock,
    fixture: { item: trailerItemFixture },
    controls: [
      { name: 'item.resourceId', label: 'Resource id', kind: 'text' },
      { name: 'item.payload.youtubeId', label: 'YouTube id', kind: 'text' },
      { name: 'item.title', label: 'Title', kind: 'text' },
      { name: 'item.subtitle', label: 'Subtitle', kind: 'text' },
      { name: 'item.artworkUrl', label: 'Artwork', kind: 'text' },
    ],
    stageClass: 'max-w-5xl mt-0!',
  },
  {
    slug: 'trailer-dock-bar',
    title: 'TrailerDockBar',
    owner: 'player',
    summary:
      'Docked trailer controls: subs when YouTube offers them, speed, informational quality chip and "Abrir en YouTube".',
    component: TrailerDockBarShowcase,
    fixture: {
      title: trailerItemFixture.title,
      subtitle: trailerItemFixture.subtitle,
      status: 'paused',
      position: 48,
      duration: 90,
      positionLabel: '00:48',
      durationLabel: '01:30',
      detail: 'En pausa',
      queueCount: 4,
      isMuted: false,
      rate: 1,
      rates: [0.5, 1, 1.5, 2],
      captions: {
        tracks: [
          { languageCode: 'es', label: 'Español', isAuto: false },
          { languageCode: 'en', label: 'English', isAuto: true },
        ],
      },
      qualityHeight: 720,
      youtubeUrl: 'https://www.youtube.com/watch?v=tR8YH0G67Rk',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      statusControl,
      { name: 'position', label: 'Position (s)', kind: 'number' },
      { name: 'rate', label: 'Speed', kind: 'number' },
      { name: 'qualityHeight', label: 'Quality (p)', kind: 'number' },
      { name: 'isMuted', label: 'Muted', kind: 'boolean' },
    ],
    stageClass: 'max-w-3xl mt-0!',
  },
  {
    slug: 'trailer-fullscreen-bar',
    title: 'TrailerFullscreenBar',
    owner: 'player',
    summary:
      'Compact control row over a fullscreen trailer: play, mute, time, "Abrir en YouTube" and leaving fullscreen. It fades after 3 s without movement while playing.',
    component: TrailerFullscreenBarShowcase,
    fixture: {
      status: 'playing',
      position: 48,
      duration: 90,
      positionLabel: '00:48',
      durationLabel: '01:30',
      isMuted: false,
      youtubeUrl: 'https://www.youtube.com/watch?v=tR8YH0G67Rk',
      isHidden: false,
    },
    controls: [
      statusControl,
      { name: 'position', label: 'Position (s)', kind: 'number' },
      { name: 'isMuted', label: 'Muted', kind: 'boolean' },
      { name: 'isHidden', label: 'Faded out', kind: 'boolean' },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'trailer-stage',
    title: 'TrailerStage',
    owner: 'player',
    summary:
      'Poster facade over the hidden YouTube frame: ready, loading, end of trailer and embed error, always over our own artwork.',
    component: TrailerStageShowcase,
    fixture: {
      state: 'play',
      posterUrl: trailerItemFixture.artworkUrl,
      youtubeUrl: 'https://www.youtube.com/watch?v=tR8YH0G67Rk',
      hasNext: true,
    },
    controls: [
      {
        name: 'state',
        label: 'State',
        kind: 'select',
        options: ['play', 'loading', 'ended', 'error'],
      },
      { name: 'hasNext', label: 'Has next', kind: 'boolean' },
    ],
    stageClass: 'max-w-2xl',
  },
  {
    slug: 'trailer-link-panel',
    title: 'TrailerLinkPanel',
    owner: 'player',
    summary:
      'Field that accepts any YouTube link (youtu.be, watch, Shorts, start time) with inline feedback and play or queue actions.',
    component: TrailerLinkPanelShowcase,
    fixture: { value: 'https://youtu.be/tR8YH0G67Rk?t=15' },
    controls: [{ name: 'value', label: 'Pasted link', kind: 'text' }],
    stageClass: 'max-w-xl',
  },
]
