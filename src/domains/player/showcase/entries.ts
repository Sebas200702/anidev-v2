/**
 * Showcase entries of the player components.
 *
 * @module domains/player/showcase/entries
 * @remarks
 * `PlayerDock` is the real component (the shell docks onto it, so playing
 * from its page demonstrates the dock, the bar and the queue). The other
 * entries render the presentational views in flow with fixture data.
 */
import AudioDockBarShowcase from '@player/components/AudioDockBar/AudioDockBarShowcase.astro'
import MiniPlayerShowcase from '@player/components/MiniPlayer/MiniPlayerShowcase.astro'
import PlayerDock from '@player/components/PlayerDock/PlayerDock.astro'
import QueueColumnShowcase from '@player/components/QueueColumn/QueueColumnShowcase.astro'
import TrailerDockBarShowcase from '@player/components/TrailerDockBar/TrailerDockBarShowcase.astro'
import TrailerLinkPanelShowcase from '@player/components/TrailerLinkPanel/TrailerLinkPanelShowcase.astro'
import TrailerStageShowcase from '@player/components/TrailerStage/TrailerStageShowcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import {
  musicItemFixture,
  queueRowsFixture,
  trailerItemFixture,
} from '../fixtures'

const statusControl = {
  name: 'status',
  label: 'Status',
  kind: 'select',
  options: ['playing', 'paused', 'loading', 'error'],
} as const

/** Player dock, mini-player, docked bars, queue column and trailer surfaces. */
export const playerShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'player-dock',
    title: 'PlayerDock',
    owner: 'player',
    summary:
      'Dock a page offers to the persistent player: artwork frame, audio bar slot and queue column. Press play, navigate away and the mini-player takes over.',
    component: PlayerDock,
    fixture: { item: musicItemFixture },
    controls: [
      { name: 'item.resourceId', label: 'Resource id', kind: 'text' },
      { name: 'item.payload.musicId', label: 'Track id', kind: 'number' },
      { name: 'item.title', label: 'Title', kind: 'text' },
      { name: 'item.subtitle', label: 'Artist', kind: 'text' },
      { name: 'item.artworkUrl', label: 'Artwork', kind: 'text' },
    ],
    stageClass: 'max-w-5xl',
  },
  {
    slug: 'mini-player',
    title: 'MiniPlayer',
    owner: 'player',
    summary:
      'Floating card: clean artwork, title row and transport row. The live card is draggable and snaps per preference.',
    component: MiniPlayerShowcase,
    fixture: {
      title: musicItemFixture.title,
      subtitle: musicItemFixture.subtitle,
      artworkUrl: musicItemFixture.artworkUrl,
      status: 'playing',
      progress: 0.25,
      positionLabel: '00:55',
      durationLabel: '03:42',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'subtitle', label: 'Artist', kind: 'text' },
      statusControl,
      { name: 'progress', label: 'Progress (0-1)', kind: 'number' },
    ],
    stageClass: 'max-w-xs',
  },
  {
    slug: 'audio-dock-bar',
    title: 'AudioDockBar',
    owner: 'player',
    summary:
      'Docked audio-mode control block: hero play, mono times, sectioned timeline, metadata line and tickets.',
    component: AudioDockBarShowcase,
    fixture: {
      title: musicItemFixture.title,
      artist: musicItemFixture.subtitle,
      status: 'paused',
      position: 55,
      duration: 222,
      positionLabel: '00:55',
      durationLabel: '03:42',
      detail: 'En pausa',
      queueCount: 4,
      isMuted: false,
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'artist', label: 'Artist', kind: 'text' },
      statusControl,
      { name: 'position', label: 'Position (s)', kind: 'number' },
      { name: 'isMuted', label: 'Muted', kind: 'boolean' },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'queue-column',
    title: 'QueueColumn',
    owner: 'player',
    summary:
      'Read-only side queue: the current item, what is next and the history, with generic rows.',
    component: QueueColumnShowcase,
    fixture: queueRowsFixture,
    controls: [{ name: 'summary', label: 'Summary', kind: 'text' }],
    stageClass: 'max-w-sm',
  },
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
    stageClass: 'max-w-5xl',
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
