/**
 * Types of the loading bar.
 *
 * @module shared/components/loading-bar/types
 */

export interface LoadingBarProps {
  /** Pin to the bottom edge of the nearest positioned ancestor. */
  isAbsolute?: boolean
  class?: string
  [attribute: `data-${string}`]: string | boolean | undefined
}
