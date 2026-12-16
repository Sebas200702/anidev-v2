/**
 * Types of the shared {@link Icon}.
 *
 * @module shared/components/icon/types
 */
import type { TablerIcon } from '@tabler/icons-react'

/** A Tabler React icon component (`IconStarFilled`, …). */
export type IconComponent = TablerIcon

/** Props of `Icon`. */
export interface IconProps {
  /** The Tabler icon to draw. */
  icon: IconComponent
  class?: string
  /** Stroke width for an icon outside the sprite (CSS sets 1.5 anyway). */
  strokeWidth?: number
  [attribute: string]: unknown
}
