/**
 * Public exports for the manga view helpers.
 *
 * @module domains/player/utils/manga-view
 */
export {
  formatMetaLine,
  formatPageCounter,
  getHeroDirection,
  getSections,
  getVisibleIndices,
  resolveNavKey,
  resolveTapZone,
} from './util'
export type { MetaLineInput, NavAction, TapZone } from './util'
export * from './summary'
export {
  NARROW_WIDTH_PX,
  collapseDouble,
  isNarrowPortrait,
  resolveEffectiveFit,
  resolveEffectiveMode,
} from './effective-mode'
