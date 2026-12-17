/**
 * Pages of the person, the look of the site and the account.
 *
 * @module domains/settings/catalog/pages/site
 */
import {
  IconContrast,
  IconPlayerPause,
  IconTextSize,
} from '@tabler/icons-react'
import { range, toggle } from '../build'
import type { SettingsPage } from '../types'

export const profilePage: SettingsPage = {
  slug: 'profile',
  title: 'Profile',
  description: 'Your picture, your banner and who you are.',
  panel: 'profile',
  needsAccount: true,
  blocks: [],
}

export const themePage: SettingsPage = {
  slug: 'theme',
  title: 'Theme',
  description: 'The colors of the whole site.',
  panel: 'theme',
  blocks: [],
}

export const displayPage: SettingsPage = {
  slug: 'text-and-motion',
  title: 'Text and motion',
  description: 'Easier to read, calmer to look at.',
  blocks: [
    {
      settings: [
        {
          path: 'site.display.textSize',
          label: 'Text size',
          icon: IconTextSize,
          control: range({ min: 85, max: 130 }, '%', 5),
          fallback: 100,
        },
        {
          path: 'site.display.highContrast',
          label: 'High contrast',
          hint: 'Brighter text and borders.',
          icon: IconContrast,
          control: toggle,
          fallback: false,
        },
        {
          path: 'site.display.reducedMotion',
          label: 'Reduce motion',
          hint: 'No animations, and the home banner stays still.',
          icon: IconPlayerPause,
          control: toggle,
          fallback: false,
        },
      ],
    },
  ],
}

export const securityPage: SettingsPage = {
  slug: 'security',
  title: 'Sign-in and security',
  description: 'How you enter and where you are signed in.',
  panel: 'security',
  needsAccount: true,
  blocks: [],
}

export const privacyPage: SettingsPage = {
  slug: 'privacy',
  title: 'Privacy',
  description: 'What AniDev remembers about you.',
  panel: 'privacy',
  blocks: [],
}

export const dataPage: SettingsPage = {
  slug: 'data',
  title: 'Your preferences',
  description: 'Where this page is kept.',
  panel: 'data',
  blocks: [],
}
