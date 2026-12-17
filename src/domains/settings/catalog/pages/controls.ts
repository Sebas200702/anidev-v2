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
  IconKeyboard,
  IconRewindForward10,
  IconVolume,
} from '@tabler/icons-react'
import { option, segments, select, toggle } from '../build'
import type { SettingsPage } from '../types'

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
          label: 'Speed of the episodes',
          hint: 'From the next one you open.',
          icon: IconGauge,
          control: select(...[0.75, 1, 1.25, 1.5, 1.75, 2].map(speed)),
          fallback: DEFAULTS.rate,
        },
        {
          path: 'player.controls.jumpSeconds',
          label: 'Jump',
          hint: 'With the keys and the buttons of your headphones.',
          icon: IconRewindForward10,
          control: segments(...[5, 10, 15, 30].map(seconds)),
          fallback: DEFAULTS.jumpSeconds,
        },
        {
          path: 'player.controls.hideAfterSeconds',
          label: 'Hide the controls in full screen',
          icon: IconEyeOff,
          control: select(
            option(2, 'After 2 seconds'),
            option(3, 'After 3 seconds'),
            option(5, 'After 5 seconds'),
            option(0, 'Never')
          ),
          fallback: DEFAULTS.hideAfterSeconds,
        },
        {
          path: 'player.controls.pauseOnHidden',
          label: 'Pause when I change tabs',
          icon: IconBrowser,
          control: toggle,
          fallback: DEFAULTS.pauseOnHidden,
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
