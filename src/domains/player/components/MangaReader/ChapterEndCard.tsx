/**
 * ChapterEndCard — shown over the last page when the chapter ends.
 *
 * @module domains/player/components/MangaReader/ChapterEndCard
 * @remarks
 * Full scrim over the page (mockup FIG. 25): kicker, title, saved-progress
 * line and pills. The primary pill is the inverted next chapter; nothing
 * advances on its own.
 */
import {
  IconArrowRight,
  IconCheck,
  IconLayoutGrid,
  IconRefresh,
} from '@tabler/icons-react'

/** Props of {@link ChapterEndCard}. */
export interface ChapterEndCardProps {
  chapterNumber: number | null
  /** Page count of the chapter, for the saved-progress line. */
  total?: number
  /** Label of the next chapter, when there is one. */
  nextLabel?: string
  onNext: () => void
  onRestart: () => void
  /** Opens the chapter list; the pill is hidden without it. */
  onChapters?: () => void
}

const PILL =
  'font-label focus-visible:outline-focus rounded-editorial inline-flex h-9 cursor-pointer items-center gap-2 border-2 px-4 text-[11px] tracking-[0.18em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2'

/** End-of-chapter card with the way forward. */
export function ChapterEndCard(props: Readonly<ChapterEndCardProps>) {
  const { chapterNumber, total } = props
  return (
    <div
      data-manga-end
      className="bg-surface/70 absolute inset-0 z-10 grid place-items-center p-4 backdrop-blur-sm"
    >
      <div className="flex max-w-105 flex-col items-center gap-3.5 text-center">
        <p className="font-label text-editorial-ink text-xs font-bold tracking-[0.2em] uppercase">
          End of chapter {chapterNumber ?? ''}
        </p>
        <p className="font-label text-2xl font-bold tracking-[-0.01em] text-neutral-50 uppercase">
          Chapter complete
        </p>
        {total ? (
          <p className="flex items-center gap-2 text-[13px] text-neutral-300">
            <IconCheck aria-hidden="true" className="text-success size-4" />
            Progress saved · {total} / {total} pages
          </p>
        ) : null}
        <div className="flex flex-wrap justify-center gap-2.5">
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
              This is the last available chapter.
            </p>
          )}
          <button
            type="button"
            onClick={props.onRestart}
            className={`${PILL} bg-surface/80 border-neutral-50 text-neutral-50 backdrop-blur-sm`}
          >
            <IconRefresh aria-hidden="true" className="size-4" />
            Reread
          </button>
          {props.onChapters ? (
            <button
              type="button"
              onClick={props.onChapters}
              className={`${PILL} bg-surface/80 border-neutral-500 text-neutral-50 backdrop-blur-sm`}
            >
              <IconLayoutGrid aria-hidden="true" className="size-4" />
              Chapters
            </button>
          ) : null}
        </div>
        <p className="text-xs text-neutral-400">
          It won't advance on its own: you decide when to start the next one.
        </p>
      </div>
    </div>
  )
}
