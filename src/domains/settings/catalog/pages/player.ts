/**
 * Pages of what every kind of media shares.
 *
 * @module domains/settings/catalog/pages/player
 */
import {
  DEFAULT_PREFS,
  MINI_MAX_WIDTH_PX,
  MINI_MIN_WIDTH_PX,
} from '@player/constants'
import {
  IconArrowsVertical,
  IconPictureInPicture,
  IconPlayerTrackNext,
  IconResize,
} from '@tabler/icons-react'
import { option, range, segments, toggle } from '../build'
import type { SettingsPage } from '../types'

const { mini, video, floatOnScroll } = DEFAULT_PREFS

export const queuePage: SettingsPage = {
  slug: 'queue',
  title: 'Queue',
  description: 'What plays next, whatever it is.',
  blocks: [
    {
      settings: [
        {
          path: 'player.video.autoEnqueueNext',
          label: 'Go on to the next episode',
          hint: 'The ones that follow are added to the queue.',
          icon: IconPlayerTrackNext,
          control: toggle,
          fallback: video.autoEnqueueNext,
        },
      ],
    },
  ],
}

export const miniPage: SettingsPage = {
  slug: 'mini-player',
  title: 'Mini player',
  description: 'It follows you around AniDev.',
  preview: 'mini',
  blocks: [
    {
      settings: [
        {
          path: 'player.floatOnScroll',
          label: 'Also when I scroll past the video',
          icon: IconArrowsVertical,
          control: toggle,
          fallback: floatOnScroll,
        },
        {
          path: 'player.mini.snap',
          label: 'It sticks to',
          icon: IconPictureInPicture,
          control: segments(
            option('corners', 'Corners'),
            option('edges', 'Edges'),
            option('free', 'Nothing')
          ),
          fallback: mini.snap,
        },
        {
          path: 'player.mini.width',
          label: 'Size',
          icon: IconResize,
          control: range(
            { min: MINI_MIN_WIDTH_PX, max: MINI_MAX_WIDTH_PX },
            'px',
            20
          ),
          fallback: mini.width,
        },
      ],
    },
  ],
}
