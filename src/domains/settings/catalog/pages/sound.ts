/**
 * Page of how songs sound and follow each other.
 *
 * @module domains/settings/catalog/pages/sound
 */
import { DEFAULT_PREFS, MAX_CROSSFADE_SECONDS } from '@player/constants'
import {
  IconAdjustmentsHorizontal,
  IconMovie,
  IconMusic,
  IconTransitionRight,
} from '@tabler/icons-react'
import { option, range, segments, toggle } from '../build'
import type { SettingsPage } from '../types'

export const soundPage: SettingsPage = {
  slug: 'sound',
  title: 'Sound',
  description: 'How one song leads to the next.',
  preview: 'crossfade',
  blocks: [
    {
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
          path: 'music.normalize',
          label: 'Same volume for every song',
          icon: IconAdjustmentsHorizontal,
          control: toggle,
          fallback: false,
        },
        {
          path: 'music.mode',
          label: 'Openings and endings play the',
          icon: IconMusic,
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
