/**
 * How each people-page tab shows the gallery.
 *
 * @module domains/people/components/media-section/helpers
 */
import type { AnimeMediaItem } from '@anime/types'
import {
  PEOPLE_MEDIA_PHONE_LIMIT,
  PEOPLE_MEDIA_PREVIEW_MIN,
  PEOPLE_OVERVIEW_LIMITS,
} from '@people/constants'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

/**
 * A person's images are one kind, stored as `poster`: captions and labels
 * call them portraits.
 */
export const toPortraitItems = (
  media: readonly AnimeMediaItem[],
  locale?: Locale
) => {
  const label = translator(locale)('Portrait')
  return media.map((item) => ({ ...item, label }))
}

/**
 * @param tab - Active tab
 * @param media - Images of the entity
 * @param href - The media tab
 * @returns Gallery props (all of it on the media tab, a preview on Overview),
 * or `undefined` when the tab shows no gallery
 */
export const getMediaSectionProps = (
  tab: string,
  media: readonly AnimeMediaItem[],
  href: string
) => {
  const base = { hasKindLabels: false } as const
  if (tab === 'media') return media.length > 0 ? base : undefined
  if (tab !== 'overview' || media.length < PEOPLE_MEDIA_PREVIEW_MIN) {
    return undefined
  }
  return {
    ...base,
    limit: PEOPLE_OVERVIEW_LIMITS.media,
    phoneLimit: PEOPLE_MEDIA_PHONE_LIMIT,
    viewAllHref: href,
  } as const
}
