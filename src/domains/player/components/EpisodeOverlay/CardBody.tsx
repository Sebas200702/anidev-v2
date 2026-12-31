/**
 * The inside of a card over the video: artwork, two lines, its tickets and
 * the countdown line (board `Cards-final-3`).
 *
 * @module domains/player/components/EpisodeOverlay/CardBody
 */
import { Picture } from '@components/picture/Picture'
import { toSizedMediaUrl } from '@shared/utils/media-variant'
import type { ReactNode } from 'react'

/** Props of {@link CardBody}. */
export interface CardBodyProps {
  imageUrl?: string
  /** A poster instead of a 16:9 still. */
  isPoster?: boolean
  /** Mono line over the title. */
  meta?: string
  title: ReactNode
  /** Share (0-1) of the countdown left; without it no line is drawn. */
  remaining?: number
  /** Drops the line under reduced motion. */
  isLineStill?: boolean
  /** The tickets. */
  children: ReactNode
}

/** Solid ground of a card: readable over any frame. */
export const CARD_GROUND =
  'bg-surface-raised border-border pointer-events-auto relative grid w-85 max-w-full min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2.5 overflow-hidden rounded-editorial border p-2.5'

export function CardBody({
  imageUrl,
  isPoster = false,
  meta,
  title,
  remaining,
  isLineStill = false,
  children,
}: Readonly<CardBodyProps>) {
  return (
    <>
      {imageUrl ? (
        <span
          className={`bg-surface rounded-editorial relative block overflow-hidden ${
            isPoster
              ? 'h-18 w-12 sm:h-24 sm:w-16'
              : 'h-13.5 w-24 sm:h-18 sm:w-32'
          }`}
        >
          <Picture
            imageUrl={toSizedMediaUrl(imageUrl, 320)}
            alt=""
            loading="eager"
            imageStyles="size-full"
          />
        </span>
      ) : null}
      <div
        className={`flex min-w-0 flex-col gap-1 ${imageUrl ? '' : 'col-span-2'}`}
      >
        {meta ? <span className="card-meta">{meta}</span> : null}
        <span className="card-title line-clamp-2">{title}</span>
      </div>
      <div className="col-span-2 flex gap-2">{children}</div>
      {remaining === undefined ? null : (
        <span
          aria-hidden="true"
          data-countdown
          className={`bg-border absolute inset-x-0 bottom-0 h-0.75 ${isLineStill ? 'motion-reduce:hidden' : ''}`}
        >
          <i
            style={{ width: `${Math.max(remaining, 0) * 100}%` }}
            className="block h-full bg-neutral-300"
          />
        </span>
      )}
    </>
  )
}
