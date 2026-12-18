/**
 * Types of the search toolbar component.
 *
 * @module domains/search/components/search-toolbar/types
 */
/** One entry of the sort menu. */
export interface ToolbarSort {
  /** `default` or the sort of the URL (`score`, `year`…). */
  key: string
  label: string
  href: string
  isCurrent: boolean
}

/** Range label and sort menu of the results toolbar. */
export interface ToolbarView {
  /** `25–48`, or `0` without results. */
  range: string
  /** Label of the order in use. */
  current: string
  sorts: ToolbarSort[]
}
