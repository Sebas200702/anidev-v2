/**
 * Types of the home-section arrangement.
 *
 * @module shared/utils/home-sections/types
 */

/**
 * Minimal shape the arrangement needs from a home section.
 *
 * @remarks
 * `group: 'shelf'` marks card rails; any other group is a large feature
 * block (spotlight, banner, dossier) that should sit between shelves.
 */
export interface ArrangeableSection {
  group: string
}
