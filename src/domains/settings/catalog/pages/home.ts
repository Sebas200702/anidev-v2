/**
 * Page of the home sections.
 *
 * @module domains/settings/catalog/pages/home
 * @remarks
 * The keys are the ones the home marks its blocks with
 * (`data-home-section`); the browser hides and reorders them after the
 * cached page arrives. Left as they come, the sections keep the order of the
 * page, in which only the shelf of each place is drawn.
 */
import {
  IconBook,
  IconDeviceTv,
  IconFlame,
  IconMusic,
  IconPhoto,
  IconPlayerPlay,
  IconSearch,
  IconSparkles,
} from '@tabler/icons-react'
import { HOME_SECTION_KEYS } from '@utils/home-sections'
import { option, order, select } from '@settings/catalog/build'
import type { SettingsPage } from '@settings/catalog/types'

/** The sections of the home, in the order they have by default. */
export const HOME_SECTION_OPTIONS = [
  option('shelf-anime-1', 'First anime shelf', IconDeviceTv),
  option('continue', 'Continue where you left off', IconPlayerPlay),
  option('spotlight', 'Clear-art spotlight', IconSparkles),
  option('shelf-manga', 'Manga shelf', IconBook),
  option('banner', 'Feature banner', IconPhoto),
  option('dossier', 'Trending now', IconFlame),
  option('shelf-anime-2', 'Second anime shelf', IconDeviceTv),
  option('shelf-music', 'Music shelf', IconMusic),
  {
    ...option('search-cta', 'Search the catalog', IconSearch),
    isFixed: true as const,
  },
]

export const homePage: SettingsPage = {
  slug: 'home',
  title: 'Home',
  description: 'Which sections the home page shows and in what order.',
  preview: 'home',
  blocks: [
    {
      settings: [
        {
          path: 'site.home.sections',
          label: 'Order and visibility of each section',
          hint: 'Move a section to fix every place; while the order is untouched, the home keeps its own order and only which shelf takes each place changes.',
          icon: IconSparkles,
          control: order(...HOME_SECTION_OPTIONS),
          fallback: HOME_SECTION_KEYS.map((key) => ({ key, on: true })),
        },
      ],
    },
    {
      title: 'Continue where you left off',
      settings: [
        {
          path: 'site.home.continue',
          label: 'Anime and manga you started',
          hint: 'What the continue section lists. Off: the section is not drawn and nothing is read for it.',
          icon: IconPlayerPlay,
          control: select(
            option('together', 'Together'),
            option('separately', 'Separately'),
            option('anime', 'Only anime'),
            option('manga', 'Only manga'),
            option('off', 'Off')
          ),
          fallback: 'together',
        },
      ],
    },
  ],
}
