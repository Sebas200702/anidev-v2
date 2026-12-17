/**
 * Shared layout and parts of the entity pages.
 *
 * @module shared/components/entity-page
 * @remarks
 * Import from `@components/entity-page`. The layout ({@link EntityPage}) wraps
 * the hero, tab bar, content column and aside; the parts fill them.
 */

export { default as BarList } from './bar-list.astro'
export { default as ColumnChart } from './column-chart.astro'
export { default as EntityHero } from './entity-hero.astro'
export { default as EntityInfo } from './entity-info.astro'
export { default as EntityPage } from './entity-page.astro'
export { default as EntitySection } from './entity-section.astro'
export { default as EntityTabs } from './entity-tabs.astro'
export { default as EntityTags } from './entity-tags.astro'
export {
  getBarHeights,
  getBarWidths,
  getChartSummary,
  getInfoRowIcon,
} from './helpers'
export {
  ENTITY_TAB_FALLBACK_ICON,
  ENTITY_TAB_ICONS,
  getEntityTabIcon,
} from './tab-icons'
export type * from './types'
