/**
 * Copy of the image search page: the fact line and the empty state (S27).
 *
 * @module domains/search/components/search-image-fact/view
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { buildSearchPath, type SearchUrlState } from '@search/utils/search-url'
import type { ImageEmptyView, ImageFact } from './types'

/** `754` → `12:34`. */
const formatTimestamp = (seconds: number): string => {
  const total = Math.max(0, Math.floor(seconds))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** `EP 5 · 12:34`, `Opening` or `Ending`. */
const formatMoment = (
  scene: NonNullable<ImageSearchResult['scene']>
): string => {
  if (scene.segment) return scene.segment === 'op' ? 'Opening' : 'Ending'
  return `EP ${scene.episode} · ${formatTimestamp(scene.at ?? 0)}`
}

/** Title of an entry of the answer, from the watch order or the cards. */
const titleOf = (result: ImageSearchResult, malId: number) =>
  result.franchise?.watchOrder.find((entry) => entry.malId === malId)?.title ??
  result.results.find((card) => card.malId === malId)?.title

/**
 * What the image is, in one line: the series when only the franchise is
 * known, otherwise the entry; scene answers add episode and time.
 *
 * @returns `null` when the answer names nothing
 */
export const buildImageFact = (
  result: ImageSearchResult,
  locale?: Locale
): ImageFact | null => {
  const t = translator(locale)
  const { franchise, scene } = result
  const moment = scene ? formatMoment(scene) : undefined
  if (franchise && !franchise.imageEntry && !scene) {
    return {
      lead: t('This image belongs to the {name} series', {
        name: franchise.name,
      }),
    }
  }
  const entryId =
    scene?.malId ?? franchise?.imageEntry?.malId ?? result.results[0]?.malId
  const title = entryId === undefined ? undefined : titleOf(result, entryId)
  if (!title) return null
  // A model alone is a guess. Its cover confirmation reaches the page only
  // through the franchise entry.
  const isGuess =
    result.layer === 'vision_llm'
      ? !franchise?.imageEntry?.confident
      : !(result.confident || scene || franchise?.imageEntry)
  return {
    lead: isGuess
      ? t('Closest match for this image: {title}', { title })
      : t('This image is from {title}', { title }),
    ...(moment ? { moment } : {}),
  }
}

/**
 * Empty state of an image search page: an expired id, an image nothing
 * matched, or filters that exclude every candidate. Every link keeps the image.
 */
export const buildImageEmptyView = (
  state: SearchUrlState,
  filterCount: number,
  isExpired: boolean,
  locale?: Locale
): ImageEmptyView => {
  const t = translator(locale)
  if (isExpired) {
    return {
      title: t('This search expired'),
      text: t('This search expired. Upload the image again.'),
      actions: [],
    }
  }
  if (filterCount > 0 || state.page > 1) {
    const unfiltered = buildSearchPath({
      type: 'anime',
      img: state.img,
      genre: [],
      status: [],
      format: [],
      page: 1,
    })
    return {
      title: t('Nothing matches these filters'),
      text: t('Remove a filter or two to see every match for this image.'),
      actions: [{ label: t('Clear filters'), href: unfiltered }],
    }
  }
  return {
    title: t('No matches for this image'),
    text: t(
      'Try another image, a sharper crop or a frame with the characters.'
    ),
    actions: [],
  }
}
