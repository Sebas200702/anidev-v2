/**
 * Subtitle (second line under the title) of the quick-search preview panel.
 *
 * @module domains/search/components/quick-search/preview/subtitle
 */
import { translateLabel } from '@search/utils/localize-row'
import { qsWords, qsText } from '@search/components/quick-search/text'
import { format } from '@shared/i18n/messages'
import {
  getOwnPreview,
  QUICK_SEARCH_PREVIEW_SONG_TYPES,
  toSentenceCase,
  type QuickSearchPreview,
} from '@search/utils/preview-facts'
import type { QuickSearchRow } from '@search/utils/search-rows'

/** Second line under the title. */
export const getPreviewSubtitle = (
  row: QuickSearchRow,
  preview?: QuickSearchPreview
): string | undefined => {
  const join = (...parts: (string | null | undefined)[]) =>
    parts.filter(Boolean).join(' · ') || undefined
  const songType = QUICK_SEARCH_PREVIEW_SONG_TYPES[row.badge ?? '']
  switch (row.type) {
    case 'anime':
      return join(row.subtitle, getOwnPreview('anime', preview)?.titleJapanese)
    case 'music':
      return join(
        row.subtitle,
        row.meta &&
          format(qsText().themeOf, {
            type: qsWords()
              .text(songType ?? 'Theme')
              .toLowerCase(),
            anime: row.meta,
          })
      )
    case 'characters':
      return (
        row.meta &&
        join(
          format(qsText().inAnime, {
            role: row.tag
              ? translateLabel(qsWords(), toSentenceCase(row.tag) ?? row.tag)
              : qsText().roleFallback,
            anime: row.meta,
          })
        )
      )
    case 'artists':
      return row.subtitle && format(qsText().topSong, { title: row.subtitle })
    case 'staff':
      return join(getOwnPreview('staff', preview)?.kanji, row.subtitle)
    case 'magazines':
      return row.subtitle && format(qsText().topManga, { title: row.subtitle })
    default:
      return row.subtitle
  }
}
