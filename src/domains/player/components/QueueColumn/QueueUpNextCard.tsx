/**
 * QueueUpNextCard — the next chapter above the queue, presentational.
 *
 * @module domains/player/components/QueueColumn/QueueUpNextCard
 * @remarks
 * Manga FIG. 03: a labelled card with the cover, the chapter number and the
 * title; pressing it reads that chapter.
 */
import type { UpNextCard } from './manga-rows'

/** Props of {@link QueueUpNextCard}. */
export interface QueueUpNextCardProps {
  card: UpNextCard
  onSelect: (uid: string) => void
}

/** Next-chapter card. */
export function QueueUpNextCard({
  card,
  onSelect,
}: Readonly<QueueUpNextCardProps>) {
  const { uid, title, chapterLabel, artworkUrl } = card
  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
        Up next
      </h3>
      <button
        type="button"
        aria-label={`Play ${title}`}
        onClick={() => onSelect(uid)}
        className="focus-visible:outline-focus flex cursor-pointer flex-col gap-2.5 rounded-editorial text-left focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <span className="relative aspect-video overflow-hidden rounded-editorial bg-neutral-900">
          {artworkUrl ? (
            <img src={artworkUrl} alt="" className="size-full object-cover" />
          ) : null}
        </span>
        <span className="font-label text-[11px] tracking-[0.18em] text-brand-300">
          {chapterLabel}
        </span>
        <span className="text-[15px] leading-snug font-semibold text-neutral-50">
          {title}
        </span>
      </button>
    </section>
  )
}
