/**
 * Helpers of the parent entity card.
 *
 * @module domains/player/components/parent-entity-card/helpers
 */
import { ENTITY_COPY } from './constants'
import type { EntityCopy, ParentEntityKind } from './types'

/**
 * Kicker, call to action and placeholder plate of an entity kind.
 *
 * @example
 * getEntityCopy('artist').cta // 'View artist'
 */
export const getEntityCopy = (kind: ParentEntityKind): EntityCopy =>
  ENTITY_COPY[kind]

/**
 * Synopsis to show, or `undefined` to hide the paragraph.
 *
 * @remarks Unlike the item block, an entity without a synopsis simply shows
 * none: its title, meta and link already say what it is.
 */
export const getEntitySynopsis = (
  text: string | null | undefined
): string | undefined => text?.trim() || undefined
