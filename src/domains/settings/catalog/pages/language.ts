/**
 * Page of the language.
 *
 * @module domains/settings/catalog/pages/language
 */
import { DEFAULT_PREFS } from '@player/constants'
import {
  IconArrowsShuffle,
  IconBadgeCc,
  IconDeviceTv,
  IconLanguage,
  IconMicrophone,
  IconTypography,
} from '@tabler/icons-react'
import { option, segments, select } from '../build'
import type { SettingsPage } from '../types'

const { language } = DEFAULT_PREFS

const LANGUAGES = [
  option('es-419', 'Español (Latinoamérica)'),
  option('es', 'Español (España)'),
  option('en', 'English'),
  option('pt-BR', 'Português (Brasil)'),
  option('fr', 'Français'),
  option('de', 'Deutsch'),
  option('it', 'Italiano'),
  option('ar', 'العربية'),
]

export const languagePage: SettingsPage = {
  slug: 'language',
  title: 'Language',
  description:
    'What an episode starts with. A language you choose in one anime wins there.',
  blocks: [
    {
      settings: [
        {
          path: 'player.language.preferred',
          label: 'Preferred language',
          icon: IconLanguage,
          control: select(
            option('auto', 'The one of my browser'),
            ...LANGUAGES
          ),
          fallback: language.preferred,
        },
        {
          path: 'player.language.fallback',
          label: 'If it is not available',
          icon: IconArrowsShuffle,
          control: select(
            option('auto', 'The one of my browser'),
            ...LANGUAGES
          ),
          fallback: language.fallback,
        },
        {
          path: 'player.language.audio',
          label: 'I watch episodes',
          hint: 'What plays first when both exist.',
          icon: IconDeviceTv,
          control: segments(
            option('sub', 'Subtitled', IconBadgeCc),
            option('dub', 'Dubbed', IconMicrophone)
          ),
          fallback: language.audio,
        },
        {
          path: 'site.language.titles',
          label: 'Titles',
          hint: 'How anime titles read on cards. A title that has none in that language stays in Romaji.',
          icon: IconTypography,
          control: select(
            option('romaji', 'Romaji'),
            option('en', 'English'),
            option('ja', 'Japanese'),
            option('preferred', 'Follow my preferred language')
          ),
          fallback: 'romaji',
        },
      ],
    },
  ],
}
