/**
 * Stable names of the home sections.
 *
 * @module shared/utils/home-sections/keys
 * @remarks
 * The page draws which shelf takes each place, so a preference cannot refer
 * to a position. Each block has a key that never depends on that order: the
 * feature blocks use their own name, the shelves their catalog and, when a
 * catalog has more than one shelf, its place among them in the layout.
 */
import { HOME_SHELF_LAYOUT, type HomeShelfKind } from '@utils/home-shelf'

/** Key of the nth (0-based) shelf of a catalog in {@link HOME_SHELF_LAYOUT}. */
export const getHomeShelfKey = (kind: HomeShelfKind, index: number): string => {
  const count = HOME_SHELF_LAYOUT.filter((item) => item === kind).length
  return count > 1 ? `shelf-${kind}-${index + 1}` : `shelf-${kind}`
}

/** Keys of the shelves, in layout order. */
export const HOME_SHELF_KEYS: readonly string[] = HOME_SHELF_LAYOUT.map(
  (kind, index) =>
    getHomeShelfKey(
      kind,
      HOME_SHELF_LAYOUT.slice(0, index).filter((item) => item === kind).length
    )
)

const [firstShelf = '', secondShelf = '', ...otherShelves] = HOME_SHELF_KEYS

/** Every home section below the hero, in the order the page draws them. */
export const HOME_SECTION_KEYS: readonly string[] = [
  firstShelf,
  'continue',
  'spotlight',
  secondShelf,
  'banner',
  'dossier',
  ...otherShelves,
  'search-cta',
]

/**
 * The default order saved preferences were stored with before the page fixed
 * its own. A list still in this order was never moved.
 */
export const PREVIOUS_HOME_SECTION_KEYS: readonly string[] = [
  'spotlight',
  'continue',
  'banner',
  'dossier',
  ...HOME_SHELF_KEYS,
  'search-cta',
]

/** Key of the shelf in a slot of {@link HOME_SHELF_LAYOUT}. */
export const getHomeShelfSlotKey = (slot: number): string =>
  HOME_SHELF_KEYS[slot] ?? `shelf-${slot}`
