/**
 * Helpers of the item context block.
 *
 * @module domains/player/components/item-context/helpers
 */
import { ARTWORK_FRAMES, ITEM_NOUNS, NAV_FALLBACKS } from './constants'
import type {
  ArtworkAspect,
  ArtworkFrame,
  ContextItemKind,
  ItemDescription,
  NavSide,
} from './types'

/**
 * Rendered box of the artwork for an aspect.
 *
 * @example
 * getArtworkFrame('video') // { width: 192, height: 108, … }
 */
export const getArtworkFrame = (aspect: ArtworkAspect): ArtworkFrame =>
  ARTWORK_FRAMES[aspect]

/**
 * Description to show, or the honest "no description yet" copy.
 *
 * @remarks Catalog rows often lack a synopsis (songs and chapters never have
 * one today), so the block says so instead of leaving a gap.
 * @example
 * getItemDescription(undefined, 'song').text // 'This song has no description yet.'
 */
export const getItemDescription = (
  text: string | null | undefined,
  kind: ContextItemKind
): ItemDescription => {
  const trimmed = text?.trim()
  if (trimmed) return { text: trimmed, isEmpty: false }
  return {
    text: `This ${ITEM_NOUNS[kind]} has no description yet.`,
    isEmpty: true,
  }
}

/**
 * Copy of the disabled navigation card for a missing neighbour.
 *
 * @example
 * getNavFallback('episode', 'previous') // 'This is the first episode'
 */
export const getNavFallback = (kind: ContextItemKind, side: NavSide): string =>
  NAV_FALLBACKS[kind][side]
