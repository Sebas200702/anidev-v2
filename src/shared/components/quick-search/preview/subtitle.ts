/**
 * Subtitle (second line under the title) of the quick-search preview panel.
 *
 * @module shared/components/quick-search/preview/subtitle
 */
import {
  getOwnPreview,
  QUICK_SEARCH_PREVIEW_SONG_TYPES,
  toSentenceCase,
} from '@utils/preview-facts'
import type { QuickSearchPreview } from '@utils/preview-facts'
import type { QuickSearchRow } from '@utils/search-rows'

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
        row.meta && `${songType?.toLowerCase() ?? 'theme'} of ${row.meta}`
      )
    case 'characters':
      return (
        row.meta && join(`${toSentenceCase(row.tag) ?? 'In'} in ${row.meta}`)
      )
    case 'artists':
      return row.subtitle && `Top song: ${row.subtitle}`
    case 'staff':
      return join(getOwnPreview('staff', preview)?.kanji, row.subtitle)
    case 'magazines':
      return row.subtitle && `Top manga: ${row.subtitle}`
    default:
      return row.subtitle
  }
}
