/**
 * Page of the list and the progress of the person.
 *
 * @module domains/settings/catalog/pages/lists
 */
import {
  IconBookmark,
  IconLink,
  IconLock,
  IconPlaylist,
  IconProgressCheck,
  IconRefresh,
  IconWorld,
} from '@tabler/icons-react'
import {
  option,
  range,
  segments,
  select,
  toggle,
} from '@settings/catalog/build'
import type { SettingsPage } from '@settings/catalog/types'

export const listsPage: SettingsPage = {
  slug: 'lists',
  title: 'Lists and progress',
  description: 'How AniDev keeps count for you.',
  blocks: [
    {
      settings: [
        {
          path: 'site.lists.defaultStatus',
          label: 'New titles go to',
          icon: IconBookmark,
          control: select(
            option('plan_to_watch', 'Plan to watch'),
            option('watching', 'Watching'),
            option('ask', 'Ask me')
          ),
          fallback: 'plan_to_watch',
          account: true,
        },
        {
          path: 'site.lists.moveAsIWatch',
          label: 'Move them as I watch or read',
          hint: 'To Watching when you start, to Completed when you finish.',
          icon: IconRefresh,
          control: toggle,
          fallback: true,
          account: true,
        },
        {
          path: 'site.lists.completionThreshold',
          label: 'An episode counts from',
          icon: IconProgressCheck,
          control: range({ min: 70, max: 100 }, '%', 5, 100),
          fallback: 0.9,
        },
        {
          path: 'site.lists.playlistVisibility',
          label: 'New playlists are',
          icon: IconPlaylist,
          control: segments(
            option('private', 'Private', IconLock),
            option('unlisted', 'With link', IconLink),
            option('published', 'Public', IconWorld)
          ),
          fallback: 'private',
          account: true,
        },
      ],
    },
  ],
}
