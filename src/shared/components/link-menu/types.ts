/**
 * Props contract of the link menu.
 *
 * @module shared/components/link-menu/types
 */

/** One destination of the menu. */
export interface LinkMenuItem {
  label: string
  /** Shorter wording for the closed menu; defaults to `label`. */
  summary?: string
  href: string
  isCurrent: boolean
  /** Extra `data-*` attributes of the link. */
  data?: Record<`data-${string}`, string>
}
