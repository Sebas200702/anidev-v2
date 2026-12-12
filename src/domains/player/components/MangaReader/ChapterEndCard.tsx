/**
 * ChapterEndCard — shown over the last page when the chapter ends.
 *
 * @module domains/player/components/MangaReader/ChapterEndCard
 */
import { IconArrowRight, IconRefresh } from '@tabler/icons-react'

/** Props of {@link ChapterEndCard}. */
export interface ChapterEndCardProps {
  chapterNumber: number | null
  /** Label of the next chapter, when there is one. */
  nextLabel?: string
  onNext: () => void
  onRestart: () => void
}

const BUTTON =
  'font-label focus-visible:outline-focus rounded-editorial inline-flex h-10 cursor-pointer items-center gap-2 border-2 px-4 text-[11px] tracking-[0.16em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2'

/** End-of-chapter card with the way forward. */
export function ChapterEndCard(props: ChapterEndCardProps) {
  return (
    <div
      data-manga-end
      className="bg-surface/80 absolute inset-0 z-10 grid place-items-center p-4 backdrop-blur-sm"
    >
      <div className="border-border-strong bg-surface-raised shadow-lift rounded-editorial flex w-full max-w-sm flex-col gap-4 border-2 p-5">
        <p className="font-label text-[11px] tracking-[0.2em] text-neutral-400 uppercase">
          Fin del capítulo {props.chapterNumber ?? ''}
        </p>
        {props.nextLabel ? (
          <button
            type="button"
            onClick={props.onNext}
            className={`${BUTTON} text-surface shadow-hard-sm justify-between border-neutral-50 bg-neutral-50`}
          >
            {props.nextLabel}
            <IconArrowRight aria-hidden="true" className="size-4" />
          </button>
        ) : (
          <p className="text-on-surface-muted text-sm">
            Este es el último capítulo disponible.
          </p>
        )}
        <button
          type="button"
          onClick={props.onRestart}
          className={`${BUTTON} justify-center border-neutral-500 text-neutral-50 hover:border-neutral-50`}
        >
          <IconRefresh aria-hidden="true" className="size-4" />
          Volver a leer
        </button>
      </div>
    </div>
  )
}
