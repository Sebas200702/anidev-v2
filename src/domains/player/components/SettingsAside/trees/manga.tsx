/**
 * Manga settings tree — what the gear offers in the reader.
 *
 * @module domains/player/components/SettingsAside/trees/manga
 * @remarks This chapter: language (locked and explained with one) and
 * image enhancement; Reading: mode and direction, and page display (fit,
 * zoom, animation, background, image). Previous page, thumbnails and the
 * immersive view stay on the bar.
 */
import { EnhanceMenuContent } from '@player/components/EnhanceTicket/EnhanceMenuContent'
import {
  DIRECTION_LABELS,
  FIT_LABELS,
  MODE_LABELS,
} from '@player/components/MangaDockBar/constants'
import { ShortcutsSection } from '@player/components/PrefsPanel/OtherSections'
import {
  IconBook,
  IconLanguage,
  IconLayoutColumns,
  IconSparkles,
} from '@tabler/icons-react'
import type { SettingsTree } from '../types'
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
  const reading = `${MODE_LABELS[input.mode]} · ${DIRECTION_LABELS[input.direction]}`
  const display = `${FIT_LABELS[input.fit]} · ${Math.round(input.zoom * 100)}%`
  return {
    crumb: `Chapter · ${input.chapterNumber ?? '—'}`,
    groups: [
      {
        title: 'This chapter',
        rows: [
          row(
            'language',
            IconLanguage,
            'Language',
            languageName(input.language)
          ),
          row('enhance', IconSparkles, 'Image enhancement', enhance.value, {
            isActive: enhance.isActive,
          }),
        ],
      },
      {
        title: 'Reading',
        rows: [
          row('reading', IconBook, 'Mode and direction', reading),
          row('display', IconLayoutColumns, 'Page display', display),
        ],
      },
    ],
    views: {
      language: {
        title: 'Language',
        render: () => <LanguageView input={input} />,
      },
      enhance: {
        title: 'Image enhancement',
        render: () => (
          <EnhanceMenuContent
            menu={enhance.menu}
            notice={enhance.notice}
            onChoose={enhance.onChoose}
            onOpenSettings={enhance.onOpenSettings}
          />
        ),
      },
      reading: {
        title: 'Mode and direction',
        render: () => <ReadingView input={input} />,
      },
      display: {
        title: 'Page display',
        render: () => <DisplayView input={input} />,
      },
      shortcuts: {
        title: 'Keyboard shortcuts',
        render: () => <ShortcutsSection />,
      },
    },
  }
}
