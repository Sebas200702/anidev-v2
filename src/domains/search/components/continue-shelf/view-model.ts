/**
 * Turns an entry into what its card prints.
 *
 * @module domains/search/components/continue-shelf/view-model
 */
import { clampPercent } from '@components/progress-bar/percent'
import { getItemShare } from './merge'
import type { ContinueCardView, ContinueItem } from './types'
import { withMediaRevision } from '@utils/media-revision'

const minutesLeft = (
  item: Extract<ContinueItem, { kind: 'anime' }>
): string => {
  const length = item.durationSeconds ?? 0
  if (length <= 0) return ''
  const left = Math.max(1, Math.ceil((length - item.progressSeconds) / 60))
  return `${left} min left`
}

/** The cover `/media` serves for a manga, so a card never lacks art. */
export const getMangaCoverUrl = (mangaId: number): string =>
  withMediaRevision(`/media/manga/${mangaId}/cover/large`)

/** The card of an entry: label, detail, bar share and the image to draw. */
export const toCardView = (item: ContinueItem): ContinueCardView => {
  const percent = clampPercent(getItemShare(item) * 100)
  if (item.kind === 'anime') {
    return {
      kind: 'anime',
      id: item.animeId,
      href: item.href,
      title: item.title,
      titleEnglish: item.titleEnglish ?? null,
      titleJapanese: item.titleJapanese ?? null,
      imageUrl: item.thumbnailUrl ?? item.posterUrl ?? '',
      fallbackUrl: item.posterUrl ?? '',
      label: `Ep ${item.episodeNumber}`,
      detail: minutesLeft(item),
      percent,
    }
  }
  const cover = item.coverUrl ?? getMangaCoverUrl(item.mangaId)
  return {
    kind: 'manga',
    id: item.mangaId,
    href: item.href,
    title: item.title,
    titleEnglish: item.titleEnglish ?? null,
    titleJapanese: item.titleJapanese ?? null,
    imageUrl: item.pageImageUrl ?? cover,
    fallbackUrl: cover,
    label: item.chapterNumber === null ? 'Chapter' : `Ch ${item.chapterNumber}`,
    detail: item.pageCount > 0 ? `p ${item.page + 1} / ${item.pageCount}` : '',
    percent,
  }
}
