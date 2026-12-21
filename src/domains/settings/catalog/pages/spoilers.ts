/**
 * Page of the spoilers.
 *
 * @module domains/settings/catalog/pages/spoilers
 * @remarks
 * The marked parts (`data-spoiler`) arrive in the cached page as they are;
 * the browser covers them until they are pressed.
 */
import {
  IconAlignLeft,
  IconEyeOff,
  IconHeading,
  IconPhoto,
  IconUsers,
} from '@tabler/icons-react'
import { list, option, toggle } from '@settings/catalog/build'
import type { SettingsPage } from '@settings/catalog/types'

export const spoilersPage: SettingsPage = {
  slug: 'spoilers',
  title: 'Spoilers',
  description: 'Cover what gives away a story until you press it.',
  preview: 'spoilers',
  blocks: [
    {
      settings: [
        {
          path: 'site.spoilers.episodes',
          label: 'In episodes, cover',
          hint: 'The episode number always shows.',
          icon: IconEyeOff,
          control: list(
            option('thumb', 'Thumbnail', IconPhoto),
            option('title', 'Title', IconHeading),
            option('synopsis', 'Synopsis', IconAlignLeft)
          ),
          fallback: [],
        },
        {
          path: 'site.spoilers.cast',
          label: 'Cover who is who in the cast',
          hint: 'Characters stay hidden until you press them.',
          icon: IconUsers,
          control: toggle,
          fallback: false,
        },
      ],
    },
  ],
}
