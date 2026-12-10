/**
 * Types of the top result card.
 *
 * @module domains/search/components/search-top-result/types
 */
import type { QuickSearchThumb } from '@shared/components/quick-search/types'

/** A small linked work, song or person in the context strip. */
export interface TopResultItem {
  title: string
  imageUrl?: string
  href?: string
  isRound?: boolean
}

/** The headline number on the right of the card. */
export interface TopResultMetric {
  value: string
  label?: string
  note?: string
  /** Draw a star before the value. */
  isScore?: boolean
}

/** A call to action; the first one is primary. */
export interface TopResultAction {
  label: string
  href: string
}

/** Everything the card renders, catalog-independent. */
export interface TopResultView {
  label: string
  why: string
  title: string
  subtitle?: string
  href: string
  imageUrl?: string
  shape: QuickSearchThumb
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
export type TopResultParts = Pick<
  TopResultView,
  'synopsis' | 'context' | 'metric' | 'backdropUrl'
> & { tags?: string[]; actions?: TopResultAction[] }
