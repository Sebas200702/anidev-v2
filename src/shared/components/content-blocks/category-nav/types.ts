/**
 * Types of the category navigation.
 *
 * @module shared/components/content-blocks/category-nav/types
 */
import type { IconComponent } from '@components/icon'

/** One card of {@link CategoryNav}. */
export interface CategoryNavItem {
  /** Target section id (without `#`). */
  id: string
  title: string
  count: number
  icon?: IconComponent
}
