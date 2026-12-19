/**
 * Page of how everything sounds: volumes, equalizer and how songs follow
 * each other.
 *
 * @module domains/settings/catalog/pages/sound
 */
import { DEFAULT_PREFS, MAX_CROSSFADE_SECONDS } from '@player/constants'
import {
  IconMovie,
  IconMusic,
  IconRipple,
  IconTransitionRight,
} from '@tabler/icons-react'
import { option, range, segments } from '@settings/catalog/build'
import type { SettingsPage } from '@settings/catalog/types'
import { equalizerBlock, extrasBlock } from './sound-equalizer'
import { volumeBlock } from './sound-volume'

export const soundPage: SettingsPage = {
  slug: 'sound',
  title: 'Sound',
  description: 'Volume and equalizer for everything AniDev plays.',
  preview: 'sound',
  blocks: [
    volumeBlock,
    equalizerBlock,
    extrasBlock,
    {
      title: 'Songs',
      settings: [
        {
          path: 'player.crossfadeSeconds',
          label: 'Crossfade',
          hint: 'At 0, one song starts right after the other.',
          icon: IconTransitionRight,
          control: range({ min: 0, max: MAX_CROSSFADE_SECONDS }, 's', 1),
          fallback: DEFAULT_PREFS.crossfadeSeconds,
        },
        {
          path: 'music.mode',
          label: 'Openings and endings play the',
          icon: IconRipple,
          control: segments(
            option('audio', 'Song', IconMusic),
            option('video', 'Video', IconMovie)
          ),
          fallback: 'audio',
        },
      ],
    },
  ],
}
