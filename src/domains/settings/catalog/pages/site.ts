/**
 * Pages of the person, the look of the site and the account.
 *
 * @module domains/settings/catalog/pages/site
 */
import {
  IconColorFilter,
  IconContrast,
  IconPhoto,
  IconPhotoSearch,
  IconSignature,
  IconSparkles,
  IconSpacingVertical,
  IconTextSize,
} from '@tabler/icons-react'
import { option, range, segments, toggle } from '@settings/catalog/build'
import type { SettingsPage } from '@settings/catalog/types'

export const profilePage: SettingsPage = {
  slug: 'profile',
  title: 'Profile',
  description: 'Your picture, banner and who you are.',
  panel: 'profile',
  blocks: [],
}

export const themePage: SettingsPage = {
  slug: 'theme',
  title: 'Theme',
  description: 'The colors of the whole site.',
  preview: 'site',
  panel: 'theme',
  isPanelFirst: true,
  blocks: [
    {
      settings: [
        {
          path: 'site.display.tint',
          label: 'Tint each page with its artwork',
          icon: IconColorFilter,
          control: toggle,
          fallback: false,
        },
      ],
    },
  ],
}

export const displayPage: SettingsPage = {
  slug: 'text-and-motion',
  title: 'Text and motion',
  description: 'Easier to read, calmer to look at.',
  preview: 'site',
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
          path: 'site.display.spacing',
          label: 'Space between things',
          icon: IconSpacingVertical,
          control: segments(
            option('compact', 'Compact'),
            option('normal', 'Normal'),
            option('roomy', 'Roomy')
          ),
          fallback: 'normal',
        },
        {
          path: 'site.display.highContrast',
          label: 'High contrast',
          icon: IconContrast,
          control: toggle,
          fallback: false,
        },
        {
          path: 'site.display.animations',
          label: 'Animations',
          icon: IconSparkles,
          control: segments(
            option('system', 'System'),
            option('reduced', 'Reduced'),
            option('all', 'All')
          ),
          fallback: 'system',
        },
        {
          path: 'site.display.artwork',
          label: 'Artwork behind pages',
          icon: IconPhoto,
          control: toggle,
          fallback: true,
        },
        {
          path: 'site.display.animeTitle',
          label: 'Anime titles as',
          icon: IconSignature,
          control: segments(option('logo', 'Logo'), option('text', 'Text')),
          fallback: 'logo',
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
  blocks: [
    {
      settings: [
        {
          path: 'site.privacy.imageSearch',
          label: 'Help improve image search',
          hint: 'While you watch, your browser computes small frame fingerprints that help image search find episodes. No images or personal data are sent.',
          icon: IconPhotoSearch,
          control: toggle,
          fallback: true,
        },
      ],
    },
  ],
}

export const dataPage: SettingsPage = {
  slug: 'data',
  title: 'Your preferences',
  description: 'Where this page is kept.',
  panel: 'data',
  blocks: [],
}
