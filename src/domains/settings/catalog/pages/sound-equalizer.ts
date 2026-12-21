/**
 * Equalizer and extras blocks of the Sound page.
 *
 * @module domains/settings/catalog/pages/sound-equalizer
 */
import { DEFAULT_AUDIO } from '@player/default-extras'
import {
  BAND_FREQUENCIES,
  BAND_KEYS,
  EQ_RANGE_DB,
} from '@player/engines/audio-chain/bands'
import {
  IconAdjustmentsHorizontal,
  IconArrowsLeftRight,
  IconEqual,
  IconHeadphones,
  IconMicrophone2,
  IconMoon,
  IconWaveSine,
} from '@tabler/icons-react'
import { option, range, select, toggle } from '@settings/catalog/build'
import type { Setting, SettingsBlock } from '@settings/catalog/types'

const decibels = range({ min: -EQ_RANGE_DB, max: EQ_RANGE_DB }, 'dB', 1)

const formatFrequency = (hertz: number) =>
  hertz >= 1000 ? `${hertz / 1000} kHz` : `${hertz} Hz`

const bandRows: Setting[] = BAND_KEYS.map((key) => ({
  path: `player.audio.bands.${key}`,
  label: formatFrequency(BAND_FREQUENCIES[key]),
  icon: IconWaveSine,
  control: decibels,
  fallback: DEFAULT_AUDIO.bands[key],
}))

export const equalizerBlock: SettingsBlock = {
  title: 'Equalizer',
  settings: [
    {
      path: 'player.audio.profile',
      label: 'Profile',
      hint: 'Moving a band makes it Custom, and Custom is kept.',
      icon: IconEqual,
      control: select(
        option('flat', 'Flat'),
        option('bass', 'Bass boost'),
        option('treble', 'Treble boost'),
        option('vocals', 'Vocals'),
        option('night', 'Night'),
        option('cinema', 'Cinema'),
        option('loudness', 'Loudness'),
        option('custom', 'Custom')
      ),
      fallback: DEFAULT_AUDIO.profile,
    },
    {
      path: 'player.audio.preamp',
      label: 'Preamp',
      icon: IconAdjustmentsHorizontal,
      control: decibels,
      fallback: DEFAULT_AUDIO.preamp,
    },
    ...bandRows,
  ],
}

export const extrasBlock: SettingsBlock = {
  title: 'More',
  settings: [
    {
      path: 'player.audio.isNightMode',
      label: 'Night mode',
      hint: 'Loud parts come down and quiet ones stay audible.',
      icon: IconMoon,
      control: toggle,
      fallback: DEFAULT_AUDIO.isNightMode,
    },
    {
      path: 'player.audio.isDialogueBoost',
      label: 'Dialogue boost',
      hint: 'Raises the range where voices are.',
      icon: IconMicrophone2,
      control: toggle,
      fallback: DEFAULT_AUDIO.isDialogueBoost,
    },
    {
      path: 'player.audio.balance',
      label: 'Balance',
      hint: 'Left is negative, right is positive.',
      icon: IconArrowsLeftRight,
      control: range({ min: -100, max: 100 }, '%', 5),
      fallback: DEFAULT_AUDIO.balance,
    },
    {
      path: 'player.audio.isMono',
      label: 'Mono',
      hint: 'Both ears hear the same.',
      icon: IconHeadphones,
      control: toggle,
      fallback: DEFAULT_AUDIO.isMono,
    },
  ],
}
