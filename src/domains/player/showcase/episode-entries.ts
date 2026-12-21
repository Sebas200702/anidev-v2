/**
 * Showcase entries of the episode surfaces.
 *
 * @module domains/player/showcase/episode-entries
 * @remarks
 * The episode dock is the real `PlayerDock`; the bar and the overlays render
 * their presentational views with fixture data.
 */
import EpisodeDockBarShowcase from '@player/components/EpisodeDockBar/episode-dock-bar-showcase.astro'
import EpisodeFullscreenBarShowcase from '@player/components/EpisodeFullscreenBar/episode-fullscreen-bar-showcase.astro'
import EpisodeOverlayShowcase from '@player/components/EpisodeOverlay/episode-overlay-showcase.astro'
import TouchControlsShowcase from '@player/components/TouchControls/touch-controls-showcase.astro'
import PlayerDock from '@player/components/player-dock/player-dock.astro'
import type { ShowcaseEntry } from '@components/showcase'
import {
  episodeBarFixture,
  episodeItemFixture,
  nextEpisodeFixture,
} from '@player/fixtures'
import {
  textControl,
  numberControl,
  booleanControl,
  selectControl,
  statusControl,
} from './controls'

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
      numberControl('item.payload.malId', 'MAL id'),
      numberControl('item.payload.number', 'Episode'),
      textControl('item.title', 'Title'),
      textControl('item.artworkUrl', 'Artwork'),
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
      textControl('headline', 'Headline'),
      textControl('detail', 'Detail'),
      statusControl,
      numberControl('position', 'Position (s)'),
      textControl('tickets.languageValue', 'Language'),
      textControl('tickets.qualityValue', 'Quality'),
      numberControl('tickets.rate.rate', 'Speed'),
      booleanControl('isMuted', 'Muted'),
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
      selectControl('variant', 'State', ['skip', 'restart', 'ask', 'next']),
      booleanControl('isFullscreen', 'Fullscreen'),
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
      numberControl('position', 'Position (s)'),
      booleanControl('isMuted', 'Muted'),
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
      hasModeToggle: false,
      orientation: 'landscape',
      artworkUrl: episodeItemFixture.artworkUrl,
    },
    controls: [
      textControl('title', 'Title'),
      statusControl,
      selectControl('orientation', 'Orientation', ['landscape', 'portrait']),
      numberControl('position', 'Position (s)'),
      booleanControl('isMuted', 'Muted'),
      booleanControl('hasOwnCenter', 'Frame has its own center'),
      booleanControl('isBusy', 'Buffering'),
      booleanControl('hasModeToggle', 'Audio/video toggle (music)'),
    ],
    stageClass: 'max-w-4xl',
  },
]
