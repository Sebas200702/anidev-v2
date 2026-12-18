/**
 * Page of the home sections.
 *
 * @module domains/settings/catalog/pages/home
 * @remarks
 * The keys are the ones the home marks its blocks with
 * (`data-home-section`); the browser hides and reorders them after the
 * cached page arrives. Left as they come, the sections keep the shuffled
 * order of each visit.
 */
import {
  IconBook,
  IconDeviceTv,
  IconFlame,
  IconMusic,
  IconPhoto,
  IconSearch,
  IconSparkles,
} from '@tabler/icons-react'
import { HOME_SECTION_KEYS } from '@utils/home-sections'
import { option, order } from '../build'
import type { SettingsPage } from '../types'

/** The sections of the home, in the order they have by default. */
export const HOME_SECTION_OPTIONS = [
  option('spotlight', 'Clear-art spotlight', IconSparkles),
  option('banner', 'Feature banner', IconPhoto),
  option('dossier', 'Trending now', IconFlame),
  option('shelf-anime-1', 'First anime shelf', IconDeviceTv),
  option('shelf-manga', 'Manga shelf', IconBook),
  option('shelf-anime-2', 'Second anime shelf', IconDeviceTv),
  option('shelf-music', 'Music shelf', IconMusic),
  option('search-cta', 'Search the catalog', IconSearch),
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
          hint: 'Move a section to fix its place; while the order is untouched, the sections come in a different order on each visit.',
          icon: IconSparkles,
          control: order(...HOME_SECTION_OPTIONS),
          fallback: HOME_SECTION_KEYS.map((key) => ({ key, on: true })),
        },
      ],
    },
  ],
}
