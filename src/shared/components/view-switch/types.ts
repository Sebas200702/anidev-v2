/**
 * Types of the view switch.
 *
 * @module shared/components/view-switch/types
 */

/** The two layouts of a catalog. */
export type CatalogView = 'grid' | 'list'

/** Props of {@link ViewSwitch}. */
export interface ViewSwitchProps {
  /** Radio group name; also prefixes the ids (`{name}-grid`). */
  name: string
  /** Layout the page opens with. */
  checked?: CatalogView
  class?: string
}
