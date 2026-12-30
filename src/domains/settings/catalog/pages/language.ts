/**
 * Page of the language.
 *
 * @module domains/settings/catalog/pages/language
 */
import {
  IconArrowsShuffle,
  IconBadgeCc,
  IconBook,
  IconDeviceTv,
  IconLanguage,
  IconLetterCase,
  IconMicrophone,
  IconMusic,
} from '@tabler/icons-react'
import {
  DEFAULT_FALLBACK_LANGUAGE,
  DEFAULT_PREFERRED_LANGUAGE,
  LANGUAGES,
} from '@settings/utils/languages'
import { LOCALES } from '@shared/i18n/locales'
import { option, segments, select } from '@settings/catalog/build'
import type { Setting, SettingsPage } from '@settings/catalog/types'

const languages = LANGUAGES.map(({ tag, label }) => option(tag, label))
// Every interface language, each named in itself.
const siteLanguages = LOCALES.map(({ tag, label }) => option(tag, label))
const samePreferred = option('preferred', 'Same as preferred')

/** A language that only applies to one kind of thing. */
const own = (path: string, label: string, icon: Setting['icon']): Setting => ({
  path,
  label,
  icon,
  control: select(samePreferred, ...languages),
  fallback: 'preferred',
})

export const languagePage: SettingsPage = {
  slug: 'language',
  title: 'Language',
  description: 'Choose once for everything.',
  preview: 'language',
  blocks: [
    {
      settings: [
        {
          path: 'site.language.interface',
          label: 'Site language',
          hint: "Menus and texts. Automatic follows your preferred language, or your browser's.",
          icon: IconLanguage,
          control: select(option('auto', 'Automatic'), ...siteLanguages),
          fallback: 'auto',
        },
        {
          path: 'player.language.preferred',
          label: 'Preferred language',
          hint: 'Anime titles, episodes, manga and lyrics.',
          icon: IconLanguage,
          control: select(...languages),
          fallback: DEFAULT_PREFERRED_LANGUAGE,
        },
        {
          path: 'player.language.fallback',
          label: 'If it is not available',
          icon: IconArrowsShuffle,
          control: select(
            option('en', 'English'),
            option('es', 'Español (España)'),
            option('ja', '日本語'),
            option('ask', 'Ask me')
          ),
          fallback: DEFAULT_FALLBACK_LANGUAGE,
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
          fallback: 'sub',
        },
      ],
    },
    {
      title: 'Another language only for',
      settings: [
        {
          path: 'site.language.titles',
          label: 'Titles',
          icon: IconLetterCase,
          control: select(
            samePreferred,
            option('romaji', 'Romaji'),
            option('en', 'English'),
            option('ja', '日本語')
          ),
          fallback: 'preferred',
        },
        own('site.language.episodes', 'Episodes', IconDeviceTv),
        own('site.language.manga', 'Manga', IconBook),
        own('site.language.lyrics', 'Lyrics', IconMusic),
      ],
    },
  ],
}
