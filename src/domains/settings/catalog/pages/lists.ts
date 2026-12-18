/**
 * Page of the list and the progress of the person.
 *
 * @module domains/settings/catalog/pages/lists
 */
import {
  IconBookmarkPlus,
  IconPercentage,
  IconPlayerTrackNext,
} from '@tabler/icons-react'
import { option, range, select, toggle } from '../build'
import type { SettingsPage } from '../types'

export const listsPage: SettingsPage = {
  slug: 'lists',
  title: 'Lists and progress',
  description: 'Where new titles go and how your list follows what you watch.',
  needsAccount: true,
  blocks: [
    {
      settings: [
        {
          path: 'site.lists.defaultStatus',
          label: 'New titles go to',
          hint: 'The status the add to list menu starts on.',
          icon: IconBookmarkPlus,
          control: select(
            option('plan_to_watch', 'Plan to watch'),
            option('watching', 'Watching'),
            option('on_hold', 'On hold'),
            option('completed', 'Completed'),
            option('dropped', 'Dropped')
          ),
          fallback: 'plan_to_watch',
        },
        {
          path: 'site.lists.moveAsIWatch',
          label: 'Move them as I watch',
          hint: 'Finishing an episode moves the title to Watching, and the last one to Completed. Completed and dropped titles stay.',
          icon: IconPlayerTrackNext,
          control: toggle,
          fallback: false,
        },
        {
          path: 'site.lists.completionThreshold',
          label: 'An episode counts from',
          hint: 'How much of an episode you have to see for it to count as watched.',
          icon: IconPercentage,
          control: range({ min: 50, max: 100 }, '%', 5, 100),
          fallback: 0.9,
        },
      ],
    },
  ],
}
