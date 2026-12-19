/**
 * Showcase entries of the trailer surfaces.
 *
 * @module domains/player/showcase/trailer-entries
 * @remarks
 * The trailer dock is the real `PlayerDock`: pressing play there is the only
 * moment anything is requested from YouTube. The rest render the
 * presentational views with fixture data.
 */
import PlayerDock from '@player/components/player-dock/player-dock.astro'
import TrailerDockBarShowcase from '@player/components/TrailerDockBar/trailer-dock-bar-showcase.astro'
import TrailerFullscreenBarShowcase from '@player/components/TrailerFullscreenBar/trailer-fullscreen-bar-showcase.astro'
import TrailerLinkPanelShowcase from '@player/components/TrailerLinkPanel/trailer-link-panel-showcase.astro'
import TrailerStageShowcase from '@player/components/TrailerStage/trailer-stage-showcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { trailerItemFixture } from '@player/fixtures'
import {
  textControl,
  numberControl,
  booleanControl,
  selectControl,
  statusControl,
} from './controls'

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
      textControl('item.resourceId', 'Resource id'),
      textControl('item.payload.youtubeId', 'YouTube id'),
      textControl('item.title', 'Title'),
      textControl('item.subtitle', 'Subtitle'),
      textControl('item.artworkUrl', 'Artwork'),
    ],
    stageClass: 'max-w-5xl mt-0!',
  },
  {
    slug: 'trailer-dock-bar',
    title: 'TrailerDockBar',
    owner: 'player',
    summary:
      'Docked trailer bar on the shared ControlBar: hero play, timeline, meta line with the settings summary, volume and "Open in YouTube" before the gear.',
    component: TrailerDockBarShowcase,
    fixture: {
      title: trailerItemFixture.title,
      subtitle: trailerItemFixture.subtitle,
      status: 'paused',
      position: 48,
      duration: 90,
      positionLabel: '00:48',
      durationLabel: '01:30',
      summary: 'Sub ES / 1× / 720p',
      isMuted: false,
      youtubeUrl: 'https://www.youtube.com/watch?v=tR8YH0G67Rk',
    },
    controls: [
      textControl('title', 'Title'),
      statusControl,
      numberControl('position', 'Position (s)'),
      textControl('summary', 'Summary'),
      textControl('detail', 'Notice'),
      booleanControl('isMuted', 'Muted'),
    ],
    stageClass: 'max-w-3xl mt-0!',
  },
  {
    slug: 'trailer-fullscreen-bar',
    title: 'TrailerFullscreenBar',
    owner: 'player',
    summary:
      'Compact control row over a fullscreen trailer: play, mute, time, "Open on YouTube" and leaving fullscreen. It fades after 3 s without movement while playing.',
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
      numberControl('position', 'Position (s)'),
      booleanControl('isMuted', 'Muted'),
      booleanControl('isHidden', 'Faded out'),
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
      selectControl('state', 'State', ['play', 'loading', 'ended', 'error']),
      booleanControl('hasNext', 'Has next'),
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
    controls: [textControl('value', 'Pasted link')],
    stageClass: 'max-w-xl',
  },
]
