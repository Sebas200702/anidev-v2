/**
 * ChapterEndCard — shown over the last page when the chapter ends.
 *
 * @module domains/player/components/MangaReader/ChapterEndCard
 * @remarks
 * Full scrim over the page (board `Cards-final-3`): the volume cover beside
 * the kicker, title, saved-progress line and pills. The primary pill is the inverted next chapter; nothing
 * advances on its own.
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import { toSizedMediaUrl } from '@shared/utils/media-variant'
import {
  IconArrowRight,
  IconCheck,
  IconLayoutGrid,
  IconRefresh,
} from '@tabler/icons-react'

/** Props of {@link ChapterEndCard}. */
export interface ChapterEndCardProps {
  chapterNumber: number | null
  /** Manga the chapter belongs to, and its volume cover. */
  mangaTitle?: string
  coverUrl?: string
  /** Page count of the chapter, for the saved-progress line. */
  total?: number
  /** Label of the next chapter, when there is one. */
  nextLabel?: string
  /** Says the next chapter has no source in the language being read. */
  nextNotice?: string
  onNext: () => void
  onRestart: () => void
  /** Opens the chapter list; the pill is hidden without it. */
  onChapters?: () => void
}

const PILL =
  'font-label focus-visible:outline-focus rounded-editorial inline-flex h-9 cursor-pointer items-center gap-2 border-2 px-4 text-11 tracking-[0.18em] uppercase pointer-coarse:h-11 focus-visible:outline-2 focus-visible:outline-offset-2'

/** End-of-chapter card with the way forward. */
export function ChapterEndCard(props: Readonly<ChapterEndCardProps>) {
  const { chapterNumber, total } = props
  const { mangaTitle, coverUrl } = props
  const kicker = clientText('End of chapter {number}', {
    number: chapterNumber ?? '',
  })
  return (
    <div
      data-manga-end
      className="bg-surface/90 absolute inset-0 z-10 grid place-items-center overflow-y-auto p-4 backdrop-blur-sm"
    >
      <div className="flex max-w-170 flex-col items-center gap-4 sm:flex-row sm:gap-6">
        {coverUrl ? (
          <span className="card-vol w-24 shrink-0 sm:w-37.5">
            <span aria-hidden="true" className="card-spine">
              {mangaTitle}
            </span>
            <span className="card-art">
              <Picture
                imageUrl={toSizedMediaUrl(coverUrl, 320)}
                alt=""
                loading="eager"
                imageStyles="size-full"
              />
            </span>
          </span>
        ) : null}
        <div className="flex min-w-0 flex-col items-center gap-3 text-center sm:items-start sm:text-left">
          <p className="font-label text-editorial-ink text-xs font-bold tracking-[0.2em] uppercase">
            {mangaTitle ? `${kicker} · ${mangaTitle}` : kicker}
          </p>
          <p className="font-label text-2xl font-bold tracking-[-0.01em] text-neutral-50 uppercase">
            {clientText('Chapter complete')}
          </p>
          {total ? (
            <p className="text-13 flex items-center gap-2 text-neutral-300">
              <IconCheck aria-hidden="true" className="text-success size-4" />
              {clientText('Progress saved ·')}{' '}
              {clientText('{done} / {total} pages', { done: total, total })}
            </p>
          ) : null}
          <div className="flex flex-wrap justify-center gap-2.5 sm:justify-start">
            {props.nextLabel ? (
              <button
                type="button"
                onClick={props.onNext}
                className={`${PILL} text-surface border-neutral-50 bg-neutral-50`}
              >
                {props.nextLabel}
                <IconArrowRight aria-hidden="true" className="size-4" />
              </button>
            ) : (
              <p className="text-on-surface-muted self-center text-sm">
                {chapterNumber === null
                  ? clientText('The next chapter could not be checked.')
                  : clientText('This is the last available chapter.')}
              </p>
            )}
            <button
              type="button"
              onClick={props.onRestart}
              className={`${PILL} bg-surface/80 border-neutral-50 text-neutral-50 backdrop-blur-sm`}
            >
              <IconRefresh aria-hidden="true" className="size-4" />
              {clientText('Reread')}
            </button>
            {props.onChapters ? (
              <button
                type="button"
                onClick={props.onChapters}
                className={`${PILL} bg-surface/80 border-neutral-500 text-neutral-50 backdrop-blur-sm`}
              >
                <IconLayoutGrid aria-hidden="true" className="size-4" />
                {clientText('Chapters')}
              </button>
            ) : null}
          </div>
          {props.nextNotice ? (
            <p role="status" className="text-warning text-13">
              {props.nextNotice}
            </p>
          ) : null}
          <p className="text-xs text-neutral-400">
            {clientText(
              "It won't advance on its own: you decide when to start the next one."
            )}
          </p>
        </div>
      </div>
    </div>
  )
}
