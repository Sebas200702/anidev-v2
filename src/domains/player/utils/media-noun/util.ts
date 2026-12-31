/**
 * What the copy calls a group of queue items.
 *
 * @module domains/player/utils/media-noun/util
 */
import { clientText } from '@shared/i18n/translate/client'
import type { MediaItem } from '@player/types'

const NOUNS: Record<MediaItem['kind'], string> = {
  music: 'song',
  episode: 'episode',
  manga: 'chapter',
  trailer: 'trailer',
}

/** `1 episode`, `3 chapters`. */
export const countNoun = (count: number, noun: string): string =>
  clientText(`{count} ${noun}${count === 1 ? '' : 's'}`, { count })

/** The noun the items share; `item` for a mix. */
export const nounFor = (items: readonly Pick<MediaItem, 'kind'>[]): string => {
  const kinds = new Set(items.map((item) => item.kind))
  const [kind] = kinds
  return kinds.size === 1 && kind ? NOUNS[kind] : 'item'
}
