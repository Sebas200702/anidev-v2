/**
 * Props contract of the studio page composer.
 *
 * @module domains/producer/components/studio-page/types
 */
import type { EntityTab } from '@components/entity-page'
import type {
  StudioAnimePage,
  StudioPage,
} from '@producer/services/producer-studio'
import type { StudioPageTab } from '@producer/utils/studio-page'

/** Everything the studio page renders. Named slot: `actions` (hero buttons). */
export interface StudioPageProps {
  page: StudioPage
  tab: StudioPageTab
  /** Tab bar links of the tabs that have data. */
  tabs: EntityTab[]
  /** The requested page of the Anime tab; only loaded for that tab. */
  animePage?: StudioAnimePage
}
