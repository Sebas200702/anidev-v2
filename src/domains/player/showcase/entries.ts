/**
 * Showcase entries of the player components.
 *
 * @module domains/player/showcase/entries
 * @remarks
 * `PlayerDock` is the real component (the shell docks onto it, so playing
 * from its page demonstrates the dock, the bar and the queue). The other
 * entries render the presentational views in flow with fixture data.
 */
import EpisodeDockBarShowcase from '@player/components/EpisodeDockBar/EpisodeDockBarShowcase.astro'
import EpisodeFullscreenBarShowcase from '@player/components/EpisodeFullscreenBar/EpisodeFullscreenBarShowcase.astro'
import EpisodeOverlayShowcase from '@player/components/EpisodeOverlay/EpisodeOverlayShowcase.astro'
import AudioDockBarShowcase from '@player/components/AudioDockBar/AudioDockBarShowcase.astro'
import MiniPlayerShowcase from '@player/components/MiniPlayer/MiniPlayerShowcase.astro'
import PlayerDock from '@player/components/PlayerDock/PlayerDock.astro'
import QueueColumnShowcase from '@player/components/QueueColumn/QueueColumnShowcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import {
  episodeBarFixture,
  episodeItemFixture,
  musicItemFixture,
  nextEpisodeFixture,
  queueRowsFixture,
} from '../fixtures'

const statusControl = {
  name: 'status',
  label: 'Status',
  kind: 'select',
  options: ['playing', 'paused', 'loading', 'error'],
} as const

/** Player dock, mini-player, docked audio bar and queue column. */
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
    slug: 'episode-dock',
    title: 'PlayerDock · episodio',
    owner: 'player',
    summary:
      'Dock of an episode page: the persistent player plays the episode over the frame, the bar sits below and navigating away keeps it in the mini-player.',
    component: PlayerDock,
    fixture: {
      item: episodeItemFixture,
      previousHref: '/anime/52991/episode/2',
      next: nextEpisodeFixture,
    },
    controls: [
      { name: 'item.payload.malId', label: 'MAL id', kind: 'number' },
      { name: 'item.payload.number', label: 'Episode', kind: 'number' },
      { name: 'item.title', label: 'Title', kind: 'text' },
      { name: 'item.artworkUrl', label: 'Artwork', kind: 'text' },
    ],
    stageClass: 'max-w-5xl',
  },
  {
    slug: 'episode-dock-bar',
    title: 'EpisodeDockBar',
    owner: 'player',
    summary:
      'Docked episode bar: hero play, sectioned timeline with the opening tinted, metadata line and the SUB · ES / CALIDAD / MEJORA / VEL tickets.',
    component: EpisodeDockBarShowcase,
    fixture: { ...episodeBarFixture },
    controls: [
      { name: 'headline', label: 'Headline', kind: 'text' },
      { name: 'detail', label: 'Detail', kind: 'text' },
      statusControl,
      { name: 'position', label: 'Position (s)', kind: 'number' },
      { name: 'tickets.languageValue', label: 'Language', kind: 'text' },
      { name: 'tickets.qualityValue', label: 'Quality', kind: 'text' },
      { name: 'tickets.rate.rate', label: 'Speed', kind: 'number' },
      { name: 'isMuted', label: 'Muted', kind: 'boolean' },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'episode-overlay',
    title: 'EpisodeOverlay',
    owner: 'player',
    summary:
      'Tickets and cards over the video: skip opening, automatic resume ticket, ask-to-resume card and the next-episode card.',
    component: EpisodeOverlayShowcase,
    fixture: {
      variant: 'skip',
      artworkUrl: episodeItemFixture.artworkUrl,
      isFullscreen: false,
    },
    controls: [
      {
        name: 'variant',
        label: 'State',
        kind: 'select',
        options: ['skip', 'restart', 'ask', 'next'],
      },
      { name: 'isFullscreen', label: 'Fullscreen', kind: 'boolean' },
    ],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'episode-fullscreen-bar',
    title: 'EpisodeFullscreenBar',
    owner: 'player',
    summary:
      'Compact control row over the picture while fullscreen; menus open upward and the row hides after three idle seconds.',
    component: EpisodeFullscreenBarShowcase,
    fixture: {
      ...episodeBarFixture,
      artworkUrl: episodeItemFixture.artworkUrl,
    },
    controls: [
      statusControl,
      { name: 'position', label: 'Position (s)', kind: 'number' },
      { name: 'isMuted', label: 'Muted', kind: 'boolean' },
    ],
    stageClass: 'max-w-4xl',
  },
]
