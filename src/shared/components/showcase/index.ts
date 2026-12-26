/**
 * Component showcase — registry contract, shared entries and playground UI.
 *
 * @module shared/components/showcase
 * @remarks
 * The route (`src/pages/showcase.astro`) composes the owner entry lists, decodes
 * the URL, loads the data and renders these components. Nothing here fetches.
 *
 * @see {@link module:pages/showcase}
 */

export { controlValueSchema, parseControlValues } from './control-schema'
export { resolveShowcaseProps } from './resolve-props'
export { sharedShowcaseEntries } from './entries'
export {
  groupControls,
  groupEntries,
  neighbours,
  ownerOf,
  parseWidth,
  showcaseHref,
} from './group-entries'
export type { ShowcaseControlGroup, ShowcaseGroup } from './group-entries'
export {
  SHOWCASE_DEBOUNCE_MS,
  SHOWCASE_FORM_ID,
  SHOWCASE_OWNERS,
  SHOWCASE_PATH,
  SHOWCASE_RESERVED_PARAMS,
  SHOWCASE_WIDTHS,
  SHOWCASE_WIDTH_PARAM,
} from './constants'
export { default as ShowcaseControls } from './showcase-controls.astro'
export { default as ShowcasePanel } from './showcase-panel.astro'
export { default as ShowcaseHeader } from './showcase-header.astro'
export { default as ShowcaseIndex } from './showcase-index.astro'
export { catalogGroups } from './catalog'
export { default as ShowcaseBrowse } from './showcase-browse.astro'
export { default as ShowcaseChips } from './showcase-chips.astro'
export { default as ShowcaseHero } from './showcase-hero.astro'
export { default as ShowcasePropsPanel } from './showcase-props.astro'
export { default as ShowcaseStage } from './showcase-stage.astro'
export type {
  ResolvedShowcaseProps,
  ShowcaseControl,
  ShowcaseEntry,
  ShowcaseLoadOptions,
  ShowcasePreset,
  ShowcaseProps,
  ShowcaseSource,
} from './types'
