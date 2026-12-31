/**
 * Manga settings tree — what the gear offers in the reader.
 *
 * @module domains/player/components/SettingsAside/trees/manga
 * @remarks This chapter: language (locked and explained with one) and
 * image enhancement; Reading: mode and direction, and page display (fit,
 * zoom, animation, background, image). Previous page, thumbnails and the
 * immersive view stay on the bar.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  DIRECTION_LABELS,
  FIT_LABELS,
  MODE_LABELS,
} from '@player/components/MangaDockBar/constants'
import { buildEnhanceViews } from '@player/components/SettingsAside/views/enhance-views'
import { ShortcutsSection } from '@player/components/PrefsPanel/OtherSections'
import {
  IconBook,
  IconLanguage,
  IconLayoutColumns,
  IconSparkles,
} from '@tabler/icons-react'
import type { SettingsTree } from '@player/components/SettingsAside/types'
import { row } from './labels'
import type { MangaSettingsInput } from './manga-types'
import {
  DisplayView,
  LanguageView,
  languageName,
  ReadingView,
} from './manga-views'

export type { MangaSettingsInput } from './manga-types'

export const buildMangaSettingsTree = (
  input: MangaSettingsInput
): SettingsTree => {
  const { enhance } = input
  const reading = `${clientText(MODE_LABELS[input.mode])} · ${clientText(DIRECTION_LABELS[input.direction])}`
  const display = `${clientText(FIT_LABELS[input.fit])} · ${Math.round(input.zoom * 100)}%`
  return {
    crumb: clientText('Chapter · {number}', {
      number: input.chapterNumber ?? '—',
    }),
    groups: [
      {
        title: clientText('This chapter'),
        rows: [
          row(
            'language',
            IconLanguage,
            clientText('Language'),
            languageName(input.language)
          ),
          row(
            'enhance',
            IconSparkles,
            clientText('Image enhancement'),
            enhance.value,
            {
              isActive: enhance.isActive,
            }
          ),
        ],
      },
      {
        title: clientText('Reading'),
        rows: [
          row('reading', IconBook, clientText('Mode and direction'), reading),
          row(
            'display',
            IconLayoutColumns,
            clientText('Page display'),
            display
          ),
        ],
      },
    ],
    views: {
      language: {
        title: clientText('Language'),
        render: () => <LanguageView input={input} />,
      },
      ...buildEnhanceViews(enhance),
      reading: {
        title: clientText('Mode and direction'),
        render: () => <ReadingView input={input} />,
      },
      display: {
        title: clientText('Page display'),
        render: () => <DisplayView input={input} />,
      },
      shortcuts: {
        title: clientText('Keyboard shortcuts'),
        render: () => <ShortcutsSection />,
      },
    },
  }
}
