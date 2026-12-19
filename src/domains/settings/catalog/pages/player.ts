/**
 * Page of what plays next, whatever it is.
 *
 * @module domains/settings/catalog/pages/player
 */
import { DEFAULT_PREFS } from '@player/constants'
import {
  IconBook,
  IconCloud,
  IconCopy,
  IconDeviceTv,
  IconHourglass,
  IconMusic,
  IconPlayerPlay,
  IconPlayerTrackNext,
  IconPlaylist,
  IconPlaylistAdd,
  IconStack2,
  IconZzz,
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

const { queue } = DEFAULT_PREFS

export const queuePage: SettingsPage = {
  slug: 'queue',
  title: 'Queue',
  description: 'What plays next, whatever it is.',
  preview: 'queue',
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
          path: 'player.queue.keep',
          label: 'Keep it',
          icon: IconCloud,
          control: select(
            option('session', 'Until I close AniDev'),
            option('device', 'On this device'),
            { ...option('account', 'On all my devices'), account: true }
          ),
          fallback: queue.keep,
        },
      ],
    },
    {
      title: 'Adding',
      settings: [
        {
          path: 'player.queue.addAs',
          label: 'What I add goes',
          icon: IconPlaylistAdd,
          control: segments(option('next', 'Next'), option('last', 'Last')),
          fallback: queue.addAs,
        },
        {
          path: 'player.queue.onPlay',
          label: 'Playing something else',
          icon: IconPlayerPlay,
          control: select(
            option('keep', 'Keeps the queue'),
            option('replace', 'Replaces the queue'),
            option('ask', 'Asks me')
          ),
          fallback: queue.onPlay,
        },
        {
          path: 'player.queue.allowRepeats',
          label: 'Allow repeats',
          icon: IconCopy,
          control: toggle,
          fallback: queue.allowRepeats,
        },
      ],
    },
    {
      title: 'Continuing by itself',
      settings: [
        {
          path: 'player.queue.autoNext',
          label: 'Go on to the next',
          icon: IconPlayerTrackNext,
          control: list(
            option('episode', 'Episode', IconDeviceTv),
            option('manga', 'Chapter', IconBook),
            option('music', 'Song', IconMusic)
          ),
          fallback: [...queue.autoNext],
        },
        {
          path: 'player.queue.waitSeconds',
          label: 'Wait before an episode',
          icon: IconHourglass,
          control: range({ min: 0, max: 15 }, 's', 1),
          fallback: queue.waitSeconds,
        },
        {
          path: 'player.queue.stillThereAfter',
          label: 'Ask if I am still there',
          icon: IconZzz,
          control: select(
            option(0, 'Never'),
            option(3, 'After 3 episodes'),
            option(5, 'After 5 episodes')
          ),
          fallback: queue.stillThereAfter,
        },
        {
          path: 'player.queue.onEnd',
          label: 'When nothing is left',
          icon: IconPlaylist,
          control: select(
            option('stop', 'Stop'),
            option('restart', 'Start again'),
            option('next', 'Next season'),
            option('similar', 'Play something similar'),
            option('exit', 'Exit')
          ),
          fallback: queue.onEnd,
        },
      ],
    },
  ],
}
