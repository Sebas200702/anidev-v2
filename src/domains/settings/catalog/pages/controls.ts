/**
 * Pages of the controls and their keys.
 *
 * @module domains/settings/catalog/pages/controls
 */
import { DEFAULT_CONTROLS as DEFAULTS } from '@player/default-extras'
import {
  IconBrowser,
  IconEyeOff,
  IconGauge,
  IconHandFinger,
  IconHistory,
  IconKeyboard,
  IconMaximize,
  IconPictureInPictureTop,
  IconPlayerPause,
  IconPlayerPlay,
  IconRewindForward10,
  IconVolume,
} from '@tabler/icons-react'
import { option, segments, select, toggle } from '@settings/catalog/build'
import type { SettingsPage } from '@settings/catalog/types'

const percent = (value: number) => option(value, `${value * 100}%`)
const speed = (value: number) => option(value, `${value}×`)
const seconds = (value: number) => option(value, `${value} s`)

export const controlsPage: SettingsPage = {
  slug: 'controls',
  title: 'Controls',
  description: 'The same for episodes, songs and trailers.',
  blocks: [
    {
      settings: [
        {
          path: 'player.controls.startVolume',
          label: 'Volume when I arrive',
          icon: IconVolume,
          control: select(
            option('last', 'The last one'),
            ...[0.25, 0.5, 0.75, 1].map(percent)
          ),
          fallback: DEFAULTS.startVolume,
        },
        {
          path: 'player.controls.rate',
          label: 'Speed',
          icon: IconGauge,
          control: select(...[0.75, 1, 1.25, 1.5, 1.75, 2].map(speed)),
          fallback: DEFAULTS.rate,
        },
        {
          path: 'player.controls.jumpSeconds',
          label: 'Jump',
          icon: IconRewindForward10,
          control: segments(...[5, 10, 15, 30].map(seconds)),
          fallback: DEFAULTS.jumpSeconds,
        },
        {
          path: 'player.controls.isHoldFast',
          label: 'Hold to play at 2×',
          icon: IconHandFinger,
          control: toggle,
          fallback: DEFAULTS.isHoldFast,
        },
        {
          path: 'player.controls.hideAfterSeconds',
          label: 'Hide controls after',
          icon: IconEyeOff,
          control: select(
            option(2, '2 seconds'),
            option(3, '3 seconds'),
            option(5, '5 seconds'),
            option(0, 'Never')
          ),
          fallback: DEFAULTS.hideAfterSeconds,
        },
        {
          path: 'player.controls.isFullscreenStart',
          label: 'Start in full screen',
          icon: IconMaximize,
          control: toggle,
          fallback: DEFAULTS.isFullscreenStart,
        },
        {
          path: 'player.controls.onTabChange',
          label: 'When I change tabs',
          icon: IconBrowser,
          control: segments(
            option('play', 'Keep playing', IconPlayerPlay),
            option('pause', 'Pause', IconPlayerPause),
            option('float', 'Float', IconPictureInPictureTop)
          ),
          fallback: DEFAULTS.onTabChange,
        },
        {
          path: 'player.controls.isRemembered',
          label: 'Remember my changes in each title',
          hint: 'Language, server, speed and manga layout.',
          icon: IconHistory,
          control: toggle,
          fallback: DEFAULTS.isRemembered,
        },
      ],
    },
  ],
}

export const shortcutsPage: SettingsPage = {
  slug: 'shortcuts',
  title: 'Shortcuts',
  description: 'Choose a key, then press the new one.',
  panel: 'shortcuts',
  blocks: [
    {
      settings: [
        {
          path: 'player.controls.hasShortcuts',
          label: 'Use keyboard shortcuts',
          icon: IconKeyboard,
          control: toggle,
          fallback: DEFAULTS.hasShortcuts,
        },
      ],
    },
  ],
}
