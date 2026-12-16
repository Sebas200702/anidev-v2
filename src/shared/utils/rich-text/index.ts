/**
 * Public exports of the rich-text util unit.
 *
 * @module shared/utils/rich-text
 */
export { sanitizeHref } from './href'
export {
  collectLinkRefs,
  linkRefKey,
  localizeLinks,
  parseEntityLinkRef,
} from './link-refs'
export { LINK_SITES, type LinkRule, type LinkSite } from './registry'
export { parseRichText } from './parser'
export type * from './types'
