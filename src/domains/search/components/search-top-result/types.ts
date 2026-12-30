/**
 * Types of the top result card.
 *
 * @module domains/search/components/search-top-result/types
 */
import type { Words } from '@search/utils/localize-row'
import type { PreviewOf, QuickSearchPreview } from '@search/utils/preview-facts'
import type {
  QuickSearchRow,
  QuickSearchThumb,
} from '@search/utils/search-rows'

/** A small linked work, song or person in the context strip. */
export interface TopResultItem {
  title: string
  imageUrl?: string
  href?: string
  isRound?: boolean
}

/** The headline number on the right of the card. */
interface TopResultMetric {
  value: string
  label?: string
  note?: string
  /** Draw a star before the value. */
  isScore?: boolean
}

/** A call to action; the first one is primary. */
interface TopResultAction {
  label: string
  href: string
}

/** Everything the card renders, catalog-independent. */
export interface TopResultView {
  label: string
  why: string
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  subtitle?: string
  href: string
  imageUrl?: string
  shape: QuickSearchThumb
  /** Staff or artist name: initials stand in for a missing image. */
  personName?: string
  /** The image is a studio logo, drawn on its plate. */
  isLogoArt?: boolean
  /** Art of the duotone backdrop (the record's, or its best-known work's). */
  backdropUrl?: string
  status?: string
  badge?: string
  tag?: string
  facts: [string, string][]
  synopsis?: string
  tags: string[]
  context?: { label: string; items: TopResultItem[] }
  metric?: TopResultMetric
  actions: TopResultAction[]
}

/** Catalog-specific part of the view. */
type TopResultParts = Pick<
  TopResultView,
  'synopsis' | 'context' | 'metric' | 'backdropUrl'
> & { tags?: string[]; actions?: TopResultAction[] }

/** A linked work of a preview (`notableWorks`, `appearances`, …). */
export interface TopResultWork {
  malId: number
  title: string
  imageUrl: string
}

/**
 * Builder of the catalog-specific parts, one per preview type.
 *
 * @remarks `card` is the raw search card, for counts the row drops.
 */
export type PartsOf = {
  [Type in QuickSearchPreview['type']]: (
    row: QuickSearchRow,
    preview: PreviewOf<Type> | undefined,
    card: Record<string, unknown>,
    words?: Words
  ) => TopResultParts
}
