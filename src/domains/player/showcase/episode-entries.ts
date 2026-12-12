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
import PreviewBubbleShowcase from '@player/components/EpisodeDockBar/PreviewBubbleShowcase.astro'
import SubtitleStylePanelShowcase from '@player/components/SubtitleStylePanel/SubtitleStylePanelShowcase.astro'
import PlayerDock from '@player/components/PlayerDock/PlayerDock.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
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
  {
    slug: 'subtitle-style-panel',
    title: 'SubtitleStylePanel',
    owner: 'player',
    summary:
      'Style drawer of the own subtitle renderer: font, size, colour, background, outline and vertical position, with the sample line drawn from the same CSS mapping the live overlay uses.',
    component: SubtitleStylePanelShowcase,
    fixture: {
      style: { ...DEFAULT_SUBTITLE_STYLE },
      artworkUrl: episodeItemFixture.artworkUrl,
    },
    controls: [
      {
        name: 'style.font',
        label: 'Font',
        kind: 'select',
        options: ['body', 'serif', 'mono'],
      },
      { name: 'style.size', label: 'Size (%)', kind: 'number' },
      {
        name: 'style.color',
        label: 'Colour',
        kind: 'select',
        options: ['white', 'yellow', 'brand', 'green'],
      },
      { name: 'style.backgroundOpacity', label: 'Background', kind: 'number' },
      {
        name: 'style.outline',
        label: 'Outline',
        kind: 'select',
        options: ['none', 'thin', 'thick'],
      },
      { name: 'style.position', label: 'Position', kind: 'number' },
    ],
    stageClass: 'max-w-4xl',
  },
  {
    slug: 'timeline-preview',
    title: 'Timeline preview',
    owner: 'player',
    summary:
      'Bubble over the episode timeline while hovering or scrubbing: a 160 px storyboard frame (here a rectangle of the artwork), the time and the chapter title. Without a storyboard it falls back to a hidden low-quality video, and without that to the time alone.',
    component: PreviewBubbleShowcase,
    fixture: {
      seconds: 96,
      chapterTitle: 'Opening',
      spriteUrl: episodeItemFixture.artworkUrl,
      x: 0,
      y: 0,
      width: 320,
      height: 180,
    },
    controls: [
      { name: 'seconds', label: 'Time (s)', kind: 'number' },
      { name: 'chapterTitle', label: 'Chapter', kind: 'text' },
    ],
    stageClass: 'max-w-md',
  },
]
