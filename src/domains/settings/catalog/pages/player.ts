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
  IconApps,
  IconArrowsVertical,
  IconBook,
  IconCloud,
  IconDeviceTv,
  IconDoorExit,
  IconMagnet,
  IconMusic,
  IconPictureInPicture,
  IconPlayerStop,
  IconPlayerTrackNext,
  IconPlaylistAdd,
  IconResize,
  IconStack2,
  IconVolume,
} from '@tabler/icons-react'
import { list, option, range, segments, toggle } from '../build'
import type { SettingsPage } from '../types'

const { mini, queue, video, floatOnScroll } = DEFAULT_PREFS
const needsMini = { path: 'player.mini.isEnabled', off: false }

export const queuePage: SettingsPage = {
  slug: 'queue',
  title: 'Queue',
  description: 'What plays next, whatever it is.',
  blocks: [
    {
      settings: [
        {
          path: 'player.queue.isCombined',
          label: 'One queue for everything',
          hint: 'Episodes, songs and chapters together. Off: each kind keeps its own.',
          icon: IconStack2,
          control: toggle,
          fallback: queue.isCombined,
        },
        {
          path: 'player.queue.addAs',
          label: 'What I add goes',
          icon: IconPlaylistAdd,
          control: segments(option('next', 'Next'), option('last', 'Last')),
          fallback: queue.addAs,
        },
        {
          path: 'player.queue.isKept',
          label: 'Keep it when I close AniDev',
          hint: 'It comes back paused where you left it.',
          icon: IconCloud,
          control: toggle,
          fallback: queue.isKept,
        },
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
          path: 'player.mini.isEnabled',
          label: 'Use the mini player',
          icon: IconPictureInPicture,
          control: toggle,
          fallback: mini.isEnabled,
        },
        {
          path: 'player.mini.onLeave',
          label: 'When I leave the player without it',
          icon: IconDoorExit,
          control: segments(
            option('stop', 'Stop', IconPlayerStop),
            option('sound', 'Only sound', IconVolume)
          ),
          fallback: mini.onLeave,
        },
        {
          path: 'player.mini.kinds',
          label: 'Use it for',
          icon: IconApps,
          control: list(
            option('episode', 'Anime', IconDeviceTv),
            option('music', 'Music', IconMusic),
            option('manga', 'Manga', IconBook)
          ),
          fallback: mini.kinds,
          needs: needsMini,
        },
        {
          path: 'player.floatOnScroll',
          label: 'Also when I scroll past the video',
          icon: IconArrowsVertical,
          control: toggle,
          fallback: floatOnScroll,
          needs: needsMini,
        },
        {
          path: 'player.mini.snap',
          label: 'It sticks to',
          icon: IconMagnet,
          control: segments(
            option('corners', 'Corners'),
            option('edges', 'Edges'),
            option('free', 'Nothing')
          ),
          fallback: mini.snap,
          needs: needsMini,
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
          needs: needsMini,
        },
      ],
    },
  ],
}
