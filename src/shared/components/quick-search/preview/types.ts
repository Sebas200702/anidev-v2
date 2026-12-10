/**
 * UI-only types of the quick-search preview panel.
 *
 * @module shared/components/quick-search/preview/types
 * @remarks The payload types live in {@link module:shared/utils/preview-facts}.
 */
import type { QuickSearchPreview } from '@utils/preview-facts'

/** What the panel knows beyond the row: nothing yet, or the payload. */
export type PreviewExtra = QuickSearchPreview | 'loading' | undefined

/** Shape of a strip thumbnail. */
export type StripShape = 'poster' | 'book' | 'round'
