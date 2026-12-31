/**
 * MiniMangaView — the reader's floating card, presentational.
 * @module domains/player/components/MiniPlayer/MiniMangaView
 * @remarks Compact one-row card of mockup FIG. 28: 20 px grip strip, 52×74 current
 * page, title above the page controls (previous page, next page, open the
 * reader, close) and a 3 px page line flush on the bottom edge. A chapter is
 * read, not played, so there is no play/pause, time or video frame.
 * `data-mini-drag` starts a drag; `data-mini-media` is the rect the shell's media layer fills.
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import {
  IconArrowsDiagonal,
  IconGripVertical,
  IconPlayerSkipBack,
  IconPlayerSkipForward,
} from '@tabler/icons-react'
import type { Ref } from 'react'
import { MiniCloseButton } from './MiniCloseButton'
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
  onPreviousPage: () => void
  onNextPage: () => void
  /** `anchor`: the button pressed. */
  onClose?: (anchor: HTMLElement) => void
  /** What closing does, when it does more than that. */
  closeLabel?: string
  /** Present when the chapter has a page to go back to. */
  onExpand?: () => void
}

const ICON = 'size-5'

/** Floating mini card of the manga reader. */
export function MiniMangaView(props: Readonly<MiniMangaViewProps>) {
  const details = [props.subtitle, props.pageCounter].filter(Boolean)
  return (
    <section
      ref={props.cardRef}
      aria-label={clientText('Mini player')}
      data-mini-player
      data-mini-variant="reader"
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
          <Picture
            imageUrl={props.artworkUrl}
            alt=""
            loading="eager"
            fetchPriority="auto"
            imageStyles="size-full"
          />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap content-center gap-0.5 pt-1.5 pr-0.5 pb-0.5 pl-2.5">
        <div className="w-full min-w-0">
          <p className="font-heading text-on-surface truncate text-13 leading-tight font-bold">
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
            aria-label={clientText('Previous page')}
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
            aria-label={clientText('Next page')}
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
            aria-label={clientText('Open reader')}
            title={
              props.onExpand
                ? clientText('Open reader')
                : clientText(NO_PAGE_HINT)
            }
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
          {props.onClose ? (
            <MiniCloseButton onClose={props.onClose} label={props.closeLabel} />
          ) : null}
        </div>
      </div>
      <progress
        aria-label={clientText('Chapter progress')}
        max={100}
        value={Math.round(props.progress * 100)}
        className="absolute inset-x-0 bottom-0 h-[3px] w-full appearance-none overflow-hidden border-0 bg-neutral-700 [&::-moz-progress-bar]:bg-brand-700 [&::-webkit-progress-bar]:bg-neutral-700 [&::-webkit-progress-value]:bg-brand-700"
      />
      <p aria-live="polite" className="sr-only">
        {props.announcement}
      </p>
    </section>
  )
}
