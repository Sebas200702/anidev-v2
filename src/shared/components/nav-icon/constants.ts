/**
 * Names of the navigation icons shared by the header and the bottom nav.
 *
 * @module shared/components/nav-icon/constants
 * @remarks
 * Free of component imports so data modules (`header/constants`,
 * `bottom-nav/constants`) can type their items with it.
 */

/** Every destination or action a navigation item can draw. */
export const NAV_ICON_NAMES = [
  'home',
  'anime',
  'manga',
  'music',
  'calendar',
  'news',
  'party',
  'search',
] as const

export type NavIconName = (typeof NAV_ICON_NAMES)[number]
