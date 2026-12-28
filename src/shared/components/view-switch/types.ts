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
  /** Layout of this list until the person chooses one. */
  checked?: CatalogView
  class?: string
}
