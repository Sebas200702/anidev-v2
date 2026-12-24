/**
 * Volume block of the Sound page.
 *
 * @module domains/settings/catalog/pages/sound-volume
 */
import { DEFAULT_AUDIO } from '@player/default-extras'
import { MAX_VOLUME_PERCENT } from '@player/engines/audio-chain/gain'
import {
  IconAdjustmentsHorizontal,
  IconBrandYoutube,
  IconDeviceTv,
  IconMusic,
  IconVolume,
} from '@tabler/icons-react'
import { range, toggle } from '@settings/catalog/build'
import type { SettingsBlock } from '@settings/catalog/types'

const { volume } = DEFAULT_AUDIO
const level = range({ min: 0, max: MAX_VOLUME_PERCENT }, '%', 5)

export const volumeBlock: SettingsBlock = {
  title: 'Volume',
  settings: [
    {
      path: 'player.audio.volume.general',
      label: 'General',
      hint: 'Multiplies the three below. Above 100 % boosts the sound.',
      icon: IconVolume,
      control: level,
      fallback: volume.general,
    },
    {
      path: 'player.audio.volume.music',
      label: 'Music',
      icon: IconMusic,
      control: level,
      fallback: volume.music,
    },
    {
      path: 'player.audio.volume.anime',
      label: 'Anime',
      icon: IconDeviceTv,
      control: level,
      fallback: volume.anime,
    },
    {
      path: 'player.audio.volume.trailer',
      label: 'Trailers',
      hint: 'Trailers play inside YouTube, which cannot go over 100 %.',
      icon: IconBrandYoutube,
      control: level,
      fallback: volume.trailer,
    },
    {
      path: 'player.audio.normalize',
      label: 'Volume normalizer',
      hint: 'Songs, episodes and films come out at the same level.',
      icon: IconAdjustmentsHorizontal,
      control: toggle,
      fallback: DEFAULT_AUDIO.normalize,
    },
  ],
}
