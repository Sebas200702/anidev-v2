/**
 * @module domains/player/utils/shown-subtitle/util
 */
import type { MediaItem } from '@player/types'
import { clientText } from '@shared/i18n/translate/client'

/** The stored `Ch. 12` label stays English; only what is drawn is translated. */
export const shownSubtitle = (item: MediaItem): string | undefined => {
  const number =
    item.kind === 'manga' && /^Ch\. (.+)$/.exec(item.subtitle ?? '')?.[1]
  return number ? clientText('Ch. {number}', { number }) : item.subtitle
}
