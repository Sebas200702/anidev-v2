/**
 * Props contract of the magazine page composer.
 *
 * @module domains/producer/components/magazine-page/types
 */
import type { EntityTab } from '@components/entity-page'
import type {
  MagazinePage,
  MagazineSeriesPage,
} from '@producer/services/producer-magazine'
import type { MagazinePageTab } from '@producer/utils/magazine-page'

/** Everything the magazine page renders. Named slot: `actions` (hero buttons). */
export interface MagazinePageProps {
  page: MagazinePage
  tab: MagazinePageTab
  /** Tab bar links of the tabs that have data. */
  tabs: EntityTab[]
  /** The requested page of the Series tab; only loaded for that tab. */
  seriesPage?: MagazineSeriesPage
}
