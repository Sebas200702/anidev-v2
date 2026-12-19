/**
 * Page of what changes on mobile data and on battery.
 *
 * @module domains/settings/catalog/pages/saving
 */
import { DEFAULT_PREFS } from '@player/constants'
import {
  IconBattery2,
  IconBook,
  IconDeviceTv,
  IconMoon,
  IconMusic,
} from '@tabler/icons-react'
import { option, segments, select, toggle } from '@settings/catalog/build'
import type { SettingsPage } from '@settings/catalog/types'

const { video, saving } = DEFAULT_PREFS

export const savingPage: SettingsPage = {
  slug: 'saving',
  title: 'Data and battery',
  description: 'What changes when you are not at home.',
  blocks: [
    {
      title: 'On mobile data',
      settings: [
        {
          path: 'player.video.mobileQuality',
          label: 'Video',
          icon: IconDeviceTv,
          control: select(
            option({ mode: 'auto' }, 'Auto'),
            ...[720, 480, 360].map((height) =>
              option({ mode: 'fixed', height }, `${height}p`)
            )
          ),
          fallback: { ...video.mobileQuality },
        },
        {
          path: 'player.saving.songs',
          label: 'Songs',
          icon: IconMusic,
          control: segments(option('high', 'High'), option('light', 'Light')),
          fallback: saving.songs,
        },
        {
          path: 'player.saving.manga',
          label: 'Manga pages',
          icon: IconBook,
          control: segments(
            option('original', 'Original'),
            option('light', 'Light')
          ),
          fallback: saving.manga,
        },
      ],
    },
    {
      title: 'On battery',
      settings: [
        {
          path: 'player.saving.isEnhancePaused',
          label: 'Pause the image enhancement',
          icon: IconBattery2,
          control: toggle,
          fallback: saving.isEnhancePaused,
        },
        {
          path: 'player.saving.isSleepAllowed',
          label: 'Let the screen sleep while I read',
          icon: IconMoon,
          control: toggle,
          fallback: saving.isSleepAllowed,
        },
      ],
    },
  ],
}
