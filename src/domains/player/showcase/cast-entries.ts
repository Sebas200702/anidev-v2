/**
 * Showcase entries of the casting surfaces.
 *
 * @module domains/player/showcase/cast-entries
 */
import CastButtonShowcase from '@player/components/CastButton/cast-button-showcase.astro'
import CastStageShowcase from '@player/components/CastStage/cast-stage-showcase.astro'
import TvScreenShowcase from '@player/components/SettingsAside/tv-screen-showcase.astro'
import PipStageShowcase from '@player/components/PipStage/pip-stage-showcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { episodeItemFixture } from '@player/fixtures'
import { textControl, selectControl } from './controls'

/** Cast button states and the destination scrim. */
export const castShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'cast-button',
    title: 'CastButton',
    owner: 'player',
    summary:
      'Quiet "Cast" icon of the episode and music-video bars. Hidden when no device is reachable, pulses while connecting and shows the brand ink while a TV plays.',
    component: CastButtonShowcase,
    fixture: { phase: 'available', device: 'Living room' },
    controls: [
      selectControl('phase', 'Phase', [
        'unavailable',
        'available',
        'connecting',
        'connected',
      ]),
      textControl('device', 'Device'),
    ],
    stageClass: 'max-w-xs',
  },
  {
    slug: 'cast-stage',
    title: 'CastStage',
    owner: 'player',
    summary:
      'What the picture area shows while a TV plays the media: the artwork behind a dark scrim, the destination and the way back. The local video and the image filters stay off.',
    component: CastStageShowcase,
    fixture: {
      label: 'Playing on Living room',
      artworkUrl: episodeItemFixture.artworkUrl,
    },
    controls: [textControl('label', 'Label')],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'tv-screen-settings',
    title: 'TV screen settings',
    owner: 'player',
    summary:
      'View of the episode settings while the AniDev receiver plays: what the TV draws over the video and its accent. The choices change the TV only.',
    component: TvScreenShowcase,
    fixture: {
      episodeTitle: true,
      progressBar: true,
      clock: false,
      upNext: true,
      skipTicket: true,
      accent: undefined,
    },
    controls: [],
    stageClass: 'max-w-sm',
  },
  {
    slug: 'pip-stage',
    title: 'PipStage',
    owner: 'player',
    summary:
      'What the picture area shows while the video plays in a floating window: the artwork behind a dark scrim and the way back to the page.',
    component: PipStageShowcase,
    fixture: { artworkUrl: episodeItemFixture.artworkUrl },
    controls: [],
    stageClass: 'max-w-3xl',
  },
]
