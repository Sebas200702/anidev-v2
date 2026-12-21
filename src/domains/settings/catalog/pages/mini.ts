/**
 * Page of the mini player.
 *
 * @module domains/settings/catalog/pages/mini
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
  IconBoxAlignBottomRight,
  IconDeviceTv,
  IconDoorExit,
  IconMusic,
  IconPictureInPicture,
  IconPlayerStop,
  IconResize,
  IconVolume,
} from '@tabler/icons-react'
import {
  list,
  option,
  range,
  segments,
  select,
  toggle,
} from '@settings/catalog/build'
import type { SettingsPage } from '@settings/catalog/types'

const { mini, floatOnScroll } = DEFAULT_PREFS
const needsMini = { path: 'player.mini.isEnabled', off: false }
/** Only without the mini player: it is what happens instead of it. */
const needsNoMini = { path: 'player.mini.isEnabled', off: true }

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
          label: 'When I leave the player',
          icon: IconDoorExit,
          control: segments(
            option('stop', 'Stop', IconPlayerStop),
            option('sound', 'Only sound', IconVolume)
          ),
          fallback: mini.onLeave,
          needs: needsNoMini,
        },
      ],
    },
    {
      title: 'How it works',
      settings: [
        {
          path: 'player.mini.kinds',
          label: 'For',
          icon: IconApps,
          control: list(
            option('episode', 'Anime', IconDeviceTv),
            option('music', 'Music', IconMusic),
            option('manga', 'Manga', IconBook)
          ),
          fallback: [...mini.kinds],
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
          path: 'player.mini.place',
          label: 'Place',
          icon: IconBoxAlignBottomRight,
          control: select(
            option('bottom-right', 'Bottom right'),
            option('bottom-left', 'Bottom left'),
            option('top-right', 'Top right'),
            option('top-left', 'Top left'),
            option('free', 'Where I drop it')
          ),
          fallback: mini.place,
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
