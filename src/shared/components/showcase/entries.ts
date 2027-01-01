/**
 * Showcase entries owned by `src/shared/components`.
 *
 * @module shared/components/showcase/entries
 */
import { aboutShowcaseEntries } from './entries-about'
import { apiDocsShowcaseEntries } from './entries-api-docs'
import { pictureCreditShowcaseEntries } from './entries-picture-credit'
import { closingCtaShowcaseEntries } from './entries-closing-cta'
import { contentShowcaseEntries } from './entries-content'
import { continueShowcaseEntries } from './entries-continue'
import { designSystemShowcaseEntries } from './entries-design-system'
import { discordShowcaseEntries } from './entries-discord'
import { feedbackShowcaseEntries } from './entries-feedback'
import { genreShowcaseEntries } from './entries-genre'
import { headingShowcaseEntries } from './entries-heading'
import { infoCardShowcaseEntries } from './entries-info-card'
import { iconShowcaseEntries } from './entries-icons'
import { mediaShowcaseEntries } from './entries-media'
import { orderListShowcaseEntries } from './entries-order-list'
import { pixelArtShowcaseEntries } from './entries-pixel-art'
import { placeholderShowcaseEntries } from './entries-placeholder'
import { plateShowcaseEntries } from './entries-plate'
import { primitiveShowcaseEntries } from './entries-primitives'
import { richTextShowcaseEntries } from './entries-rich-text'
import { shareShowcaseEntries } from './entries-share'
import { queueShowcaseEntries } from './entries-queue'
import { shelfShowcaseEntries } from './entries-shelf'
import { shellShowcaseEntries } from './entries-shell'
import { statusShowcaseEntries } from './entries-status'
import { cardPatternShowcaseEntries } from './entries-card-patterns'
import { cardShowcaseEntries } from './entries-cards'
import { textFieldShowcaseEntries } from './entries-text-field'
import { viewSwitchShowcaseEntries } from './entries-view-switch'
import { paginationShowcaseEntries } from './entries-pagination'
import type { ShowcaseEntry } from './types'

/**
 * Every shared component, in index order.
 *
 * @remarks
 * Shared entries never reach into a domain: components under `src/domains/*`
 * declare their own list, because `src/shared/` must not import from a domain.
 *
 * @see {@link module:pages/showcase}
 */
export const sharedShowcaseEntries: readonly ShowcaseEntry[] = [
  ...primitiveShowcaseEntries,
  ...textFieldShowcaseEntries,
  ...contentShowcaseEntries,
  ...pictureCreditShowcaseEntries,
  ...aboutShowcaseEntries,
  ...closingCtaShowcaseEntries,
  ...discordShowcaseEntries,
  ...apiDocsShowcaseEntries,
  ...designSystemShowcaseEntries,
  ...mediaShowcaseEntries,
  ...placeholderShowcaseEntries,
  ...plateShowcaseEntries,
  ...richTextShowcaseEntries,
  ...shareShowcaseEntries,
  ...queueShowcaseEntries,
  ...statusShowcaseEntries,
  ...cardShowcaseEntries,
  ...cardPatternShowcaseEntries,
  ...genreShowcaseEntries,
  ...infoCardShowcaseEntries,
  ...viewSwitchShowcaseEntries,
  ...paginationShowcaseEntries,
  ...headingShowcaseEntries,
  ...pixelArtShowcaseEntries,
  ...iconShowcaseEntries,
  ...shelfShowcaseEntries,
  ...orderListShowcaseEntries,
  ...continueShowcaseEntries,
  ...shellShowcaseEntries,
  ...feedbackShowcaseEntries,
]
