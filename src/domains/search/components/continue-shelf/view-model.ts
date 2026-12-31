/**
 * Turns an entry into what its card prints.
 *
 * @module domains/search/components/continue-shelf/view-model
 */
import { clientText } from '@shared/i18n/translate/client'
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
  return clientText('{count} min left', { count: left })
}

const lengthOf = (seconds: number): string =>
  seconds > 0 ? `${Math.round(seconds / 60)} min` : ''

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
      label: clientText('Episode {number}', { number: item.episodeNumber }),
      detail: minutesLeft(item),
      duration: lengthOf(item.durationSeconds ?? 0),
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
    imageUrl: cover,
    fallbackUrl: cover,
    label:
      item.chapterNumber === null
        ? clientText('Chapter')
        : clientText('Chapter {number}', { number: item.chapterNumber }),
    detail:
      item.pageCount > 0
        ? clientText('Page {page} of {total}', {
            page: item.page + 1,
            total: item.pageCount,
          })
        : '',
    duration: '',
    percent,
  }
}
