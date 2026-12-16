/**
 * Showcase entries of the episode surfaces.
 *
 * @module domains/player/showcase/episode-entries
 * @remarks
 * The episode dock is the real `PlayerDock`; the bar and the overlays render
 * their presentational views with fixture data.
 */
import EpisodeDockBarShowcase from '@player/components/EpisodeDockBar/EpisodeDockBarShowcase.astro'
import EpisodeFullscreenBarShowcase from '@player/components/EpisodeFullscreenBar/EpisodeFullscreenBarShowcase.astro'
import EpisodeOverlayShowcase from '@player/components/EpisodeOverlay/EpisodeOverlayShowcase.astro'
import TouchControlsShowcase from '@player/components/TouchControls/TouchControlsShowcase.astro'
import PlayerDock from '@player/components/PlayerDock/PlayerDock.astro'
import type { ShowcaseEntry } from '@components/showcase'
import {
  episodeBarFixture,
  episodeItemFixture,
  nextEpisodeFixture,
} from '../fixtures'

const statusControl = {
  name: 'status',
  label: 'Status',
  kind: 'select',
  options: ['playing', 'paused', 'loading', 'error'],
} as const

/** Episode dock, docked bar, over-video overlay and fullscreen bar. */
export const episodeShowcaseEntries: readonly ShowcaseEntry[] = [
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
    stageClass: 'max-w-5xl mt-0!',
  },
  {
    slug: 'episode-dock-bar',
    title: 'EpisodeDockBar',
    owner: 'player',
    summary:
      'Docked episode bar: hero play, sectioned timeline with the opening tinted, metadata line and the SUB · ES / QUALITY / ENHANCE / SPEED tickets.',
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
    stageClass: 'max-w-3xl mt-0!',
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
  {
    slug: 'touch-controls',
    title: 'TouchControls',
    owner: 'player',
    summary:
      'Fullscreen controls for touch screens: transport at the center, timeline at the bottom, exit and panels at the top. A tap shows or hides them, a double tap on a side seeks 10 s.',
    component: TouchControlsShowcase,
    fixture: {
      title: episodeBarFixture.headline,
      status: 'paused',
      position: episodeBarFixture.position,
      duration: episodeBarFixture.duration,
      sections: episodeBarFixture.sections,
      skippable: episodeBarFixture.skippable,
      activeSection: episodeBarFixture.activeSection,
      canPrevious: true,
      canNext: true,
      isMuted: false,
      hasOwnCenter: false,
      orientation: 'landscape',
      artworkUrl: episodeItemFixture.artworkUrl,
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      statusControl,
      {
        name: 'orientation',
        label: 'Orientation',
        kind: 'select',
        options: ['landscape', 'portrait'],
      },
      { name: 'position', label: 'Position (s)', kind: 'number' },
      { name: 'isMuted', label: 'Muted', kind: 'boolean' },
      {
        name: 'hasOwnCenter',
        label: 'Frame has its own center',
        kind: 'boolean',
      },
    ],
    stageClass: 'max-w-4xl',
  },
]
