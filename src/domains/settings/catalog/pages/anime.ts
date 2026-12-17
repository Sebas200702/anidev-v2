/**
 * Pages of the episodes.
 *
 * @module domains/settings/catalog/pages/anime
 */
import { DEFAULT_PREFS } from '@player/constants'
import {
  IconActivity,
  IconBadgeHd,
  IconHandClick,
  IconHistory,
  IconPlayerPlay,
  IconPlayerSkipForward,
  IconWand,
} from '@tabler/icons-react'
import { option, segments, select, toggle } from '../build'
import type { SettingsPage } from '../types'

const { video, enhance } = DEFAULT_PREFS

const preset = (id: string, label: string) =>
  option({ enabled: true, preset: id }, label)

export const episodesPage: SettingsPage = {
  slug: 'episodes',
  title: 'Episodes',
  description: 'How each one starts and ends.',
  preview: 'episode',
  blocks: [
    {
      settings: [
        {
          path: 'player.video.resume',
          label: 'When I come back',
          icon: IconHistory,
          control: select(
            option('auto', 'Continue where I left off'),
            option('start', 'Start over'),
            option('ask', 'Ask me')
          ),
          fallback: video.resume,
        },
        {
          path: 'player.video.skipSegments',
          label: 'Openings and endings',
          icon: IconPlayerSkipForward,
          control: segments(
            option('never', 'Play', IconPlayerPlay),
            option('button', 'Button', IconHandClick),
            option('auto', 'Skip', IconPlayerSkipForward)
          ),
          fallback: video.skipSegments,
        },
      ],
    },
  ],
}

export const picturePage: SettingsPage = {
  slug: 'picture',
  title: 'Picture',
  description: 'How sharp it looks.',
  preview: 'episode',
  blocks: [
    {
      settings: [
        {
          path: 'player.video.quality',
          label: 'Quality',
          icon: IconBadgeHd,
          control: select(
            option({ mode: 'auto' }, 'Auto'),
            option({ mode: 'max' }, 'Highest'),
            ...[1080, 720, 480, 360].map((height) =>
              option({ mode: 'fixed', height }, `${height}p`)
            )
          ),
          fallback: { ...video.quality },
        },
        {
          path: 'player.enhance',
          label: 'Image enhancement',
          hint: 'Redraws the lines with your graphics card.',
          icon: IconWand,
          control: select(
            option({ enabled: false }, 'Off'),
            preset('performance', 'Performance'),
            preset('medium', 'Medium'),
            preset('high', 'High'),
            preset('ultra', 'Ultra'),
            preset('ultra-plus', 'Ultra+'),
            preset('custom', 'My own, from the player')
          ),
          fallback: { ...enhance },
        },
        {
          path: 'player.enhance.autoDisable',
          label: 'Turn it off if the video stutters',
          icon: IconActivity,
          control: toggle,
          fallback: enhance.autoDisable,
          needs: { path: 'player.enhance', off: { enabled: false } },
        },
      ],
    },
  ],
}
