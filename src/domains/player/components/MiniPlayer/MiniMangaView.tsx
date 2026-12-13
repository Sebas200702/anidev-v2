/**
 * MiniMangaView — the reader's floating card, presentational.
 *
 * @module domains/player/components/MiniPlayer/MiniMangaView
 * @remarks
 * Compact one-row card of mockup FIG. 28: 20 px grip strip, 52×74 current
 * page, title above the page controls (previous page, next page, open the
 * reader, close) and a 3 px page line flush on the bottom edge. A chapter is
 * read, not played, so there is no play/pause, time or video frame.
 * `data-mini-drag` starts a drag; `data-mini-media` is the rect the shell's
 * media layer fills.
 */
import {
  IconArrowsDiagonal,
  IconGripVertical,
  IconPlayerSkipBack,
  IconPlayerSkipForward,
  IconX,
} from '@tabler/icons-react'
import type { KeyboardEventHandler, Ref } from 'react'
import { MINI_BUTTON, NO_PAGE_HINT } from './MiniTransport'

/** Props of {@link MiniMangaView}. */
export interface MiniMangaViewProps {
  title: string
  /** Chapter label, such as `Ch. 61`. */
  subtitle?: string
  artworkUrl?: string
  /** `12 / 48`; empty while the chapter loads. */
  pageCounter: string
  /** 0-1 share of the chapter already read. */
  progress: number
  /** Live-region text announcing the card's position after a move. */
  announcement?: string
  cardRef?: Ref<HTMLDivElement>
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>
  onPreviousPage: () => void
  onNextPage: () => void
  onClose: () => void
  /** Present when the chapter has a page to go back to. */
  onExpand?: () => void
}

const ICON = 'size-5'

/** Floating mini card of the manga reader. */
export function MiniMangaView(props: MiniMangaViewProps) {
  const details = [props.subtitle, props.pageCounter].filter(Boolean)
  return (
    // biome-ignore lint/a11y/useSemanticElements: a landmark region with keyboard move support
    <div
      ref={props.cardRef}
      role="region"
      aria-label="Mini player"
      data-mini-player
      data-mini-variant="reader"
      onKeyDown={props.onKeyDown}
      className="border-border-strong bg-surface-raised shadow-lift focus-within:outline-focus fixed top-0 left-0 z-30 flex w-80 touch-none items-stretch overflow-hidden max-md:hidden rounded-editorial border-2 will-change-transform focus-within:outline-2 data-settling:transition-transform data-settling:duration-200 data-settling:ease-out"
    >
      <span
        data-mini-drag
        aria-hidden="true"
        className="border-border grid w-5 shrink-0 cursor-grab place-items-center border-r text-neutral-400 hover:text-neutral-200 active:cursor-grabbing"
      >
        <IconGripVertical className="size-4" strokeWidth={2} />
      </span>
      <div
        data-mini-drag
        data-mini-media
        className="bg-surface relative h-[74px] w-[52px] shrink-0 cursor-grab overflow-hidden active:cursor-grabbing"
      >
        {props.artworkUrl ? (
          <img
            src={props.artworkUrl}
            alt=""
            className="size-full object-cover"
          />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap content-center gap-0.5 pt-1.5 pr-0.5 pb-0.5 pl-2.5">
        <div className="w-full min-w-0">
          <p className="font-heading text-on-surface truncate text-[13px] leading-tight font-bold">
            {props.title}
          </p>
          {details.length > 0 ? (
            <p className="text-on-surface-muted truncate text-xs tabular-nums">
              {details.join(' · ')}
            </p>
          ) : null}
        </div>
        <div className="flex gap-0.5">
          <button
            type="button"
            aria-label="Previous page"
            className={MINI_BUTTON}
            onClick={props.onPreviousPage}
          >
            <IconPlayerSkipBack
              aria-hidden="true"
              className={ICON}
              strokeWidth={2}
            />
          </button>
          <button
            type="button"
            aria-label="Next page"
            className={MINI_BUTTON}
            onClick={props.onNextPage}
          >
            <IconPlayerSkipForward
              aria-hidden="true"
              className={ICON}
              strokeWidth={2}
            />
          </button>
          <button
            type="button"
            aria-label="Open reader"
            title={props.onExpand ? 'Open reader' : NO_PAGE_HINT}
            disabled={!props.onExpand}
            className={MINI_BUTTON}
            onClick={props.onExpand}
          >
            <IconArrowsDiagonal
              aria-hidden="true"
              className={ICON}
              strokeWidth={2}
            />
          </button>
          <button
            type="button"
            aria-label="Close player"
            className={MINI_BUTTON}
            onClick={props.onClose}
          >
            <IconX aria-hidden="true" className={ICON} strokeWidth={2} />
          </button>
        </div>
      </div>
      <div
        role="progressbar"
        aria-label="Chapter progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(props.progress * 100)}
        className="absolute inset-x-0 bottom-0 h-[3px] bg-neutral-700"
      >
        <div
          style={{ '--progress': `${props.progress * 100}%` } as never}
          className="bg-brand-700 h-full w-(--progress)"
        />
      </div>
      <p aria-live="polite" className="sr-only">
        {props.announcement}
      </p>
    </div>
  )
}
