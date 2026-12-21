/**
 * Page of the hidden titles.
 *
 * @module domains/settings/catalog/pages/hidden
 * @remarks
 * Cards carry their format (`data-format`) and the browser hides the ones
 * chosen here, so cached pages are the same for everybody. Genres are not
 * offered: cards carry no genres, and adding them would join them to every
 * card list.
 */
import { IconDeviceTv, IconEyeOff } from '@tabler/icons-react'
import { SEARCH_ANIME_FORMATS } from '@search/constants'
import { list, option } from '@settings/catalog/build'
import type { SettingsPage } from '@settings/catalog/types'

export const hiddenPage: SettingsPage = {
  slug: 'hidden-titles',
  title: 'Hidden titles',
  description: 'Leave out the kinds of anime you do not want to see on cards.',
  preview: 'hidden',
  blocks: [
    {
      settings: [
        {
          path: 'site.hidden.formats',
          label: 'Formats',
          hint: 'Hidden on lists, shelves and search. The page of a title itself still opens.',
          icon: IconEyeOff,
          control: list(
            ...SEARCH_ANIME_FORMATS.map((format) =>
              option(format, format, IconDeviceTv)
            )
          ),
          fallback: [],
        },
      ],
    },
  ],
}
