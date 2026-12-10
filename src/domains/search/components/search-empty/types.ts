/**
 * Types of the search empty component.
 *
 * @module domains/search/components/search-empty/types
 */
/** A link button of the empty state. */
export interface EmptyAction {
  label: string
  href: string
  isPrimary?: boolean
}

/** What the empty state says and offers. */
export interface EmptyView {
  title: string
  text: string
  actions: EmptyAction[]
}
