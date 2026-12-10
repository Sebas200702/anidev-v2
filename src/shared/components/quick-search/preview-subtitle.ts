/**
 * Subtitle (second line under the title) of the quick-search preview panel.
 *
 * @module shared/components/quick-search/preview-subtitle
 */
import { QUICK_SEARCH_PREVIEW_SONG_TYPES } from './preview-constants'
import { previewOf } from './preview-facts'
import { toSentenceCase } from './preview-format'
import type { QuickSearchPreview } from './preview-types'
import type { QuickSearchRow } from './types'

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
      return join(row.subtitle, previewOf('anime', preview)?.titleJapanese)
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
      return join(previewOf('staff', preview)?.kanji, row.subtitle)
    case 'magazines':
      return row.subtitle && `Top manga: ${row.subtitle}`
    default:
      return row.subtitle
  }
}
