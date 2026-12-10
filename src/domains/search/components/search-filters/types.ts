/**
 * Types of the search filter panel.
 *
 * @module domains/search/components/search-filters/types
 */
import type { SearchUrlKey } from '@search/utils/search-url'

/** One choice of a filter group. */
export interface FilterOption {
  /** Submitted value (a stored name or a slug; the route slugifies it). */
  value: string
  label: string
  isChecked: boolean
  /** Titles in the whole catalog with this value, when known. */
  count?: number
}

/** How a group is drawn. */
export type FilterGroupKind =
  | 'select'
  | 'checks'
  | 'radio'
  | 'number'
  /** A slider; `value` 0 means no minimum. */
  | 'range'
  /** Single choice drawn as a row of buttons (radios underneath). */
  | 'segment'
  /** One checkbox drawn as a switch: its first option is the value. */
  | 'toggle'
  /** Several controls side by side under one label (`children`). */
  | 'pair'
  /** Applied ids without a control: each one a remove link. */
  | 'links'

/** One filter of the panel, submitted under its URL key. */
export interface FilterGroup {
  name: SearchUrlKey
  label: string
  kind: FilterGroupKind
  options: FilterOption[]
  /** Current value of a `number` group. */
  value?: number
  min?: number
  max?: number
  step?: number
  /** Long lists start folded behind a disclosure. */
  isLong?: boolean
  /** Path without this filter; set only while the filter is applied. */
  clearHref?: string
  /** Controls of a `pair` group. */
  children?: FilterGroup[]
  /** Applied values of a `links` group. */
  links?: { label: string; href: string }[]
}

/** Database vocabularies the panel lists (resolved by the route). */
export interface FilterVocabulary {
  genres: readonly string[]
  demographics: readonly string[]
  /** Catalog-wide count per stored value, per filter field. */
  counts?: Partial<Record<string, Record<string, number>>>
}
