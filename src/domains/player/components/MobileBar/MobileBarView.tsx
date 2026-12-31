/**
 * MobileBarView — the 56 px bottom bar that replaces the mini card on small
 * screens, presentational.
 *
 * @module domains/player/components/MobileBar/MobileBarView
 * @remarks
 * Thumbnail by kind (video 64×36, audio 40×40, manga 32×44), 44 px buttons;
 * the title opens the item's page. Manga shows page controls instead of play/pause (FIG. 29). Swipes arrive as pointer handlers.
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import type { PlaybackStatus } from '@player/types'
import type { MiniVariant } from '@player/utils/mini-variant'
import type { PointerEventHandler, ReactNode } from 'react'
import { MobileBarControls } from './MobileBarControls'

/** Thumbnail shape of the item kind. */
export type BarThumb = 'video' | 'square' | 'portrait'

/** Props of {@link MobileBarView}. */
export interface MobileBarViewProps {
  title: string
  subtitle?: string
  /** Line being sung; replaces the subtitle while a synced song plays. */
  lyricLine?: string
  artworkUrl?: string
  thumb: BarThumb
  /** `reader` swaps play/pause for page controls (manga). Defaults to `media`. */
  variant?: MiniVariant
  status: PlaybackStatus
  /** Music buffers or switches: play/pause shows a ring. */
  isBusy?: boolean
  /** 0-1. */
  progress: number
  onToggle: () => void
  onNext: () => void
  /** Previous page; the reader variant only. */
  onPrevious?: () => void
  onQueue: () => void
  /** `anchor`: the button pressed. */
  onClose?: (anchor: HTMLElement) => void
  /** What closing does, when it does more than that. */
  closeLabel?: string
  /** Band above the bar: the room the player belongs to. */
  banner?: ReactNode
  /** Present when the item has a page to expand to. */
  onExpand?: () => void
  onPointerDown?: PointerEventHandler<HTMLDivElement>
  onPointerUp?: PointerEventHandler<HTMLDivElement>
}

const THUMB_CLASS: Record<BarThumb, string> = {
  video: 'h-9 w-16',
  square: 'size-10',
  portrait: 'h-11 w-8',
}

const TITLE =
  'focus-visible:outline-focus min-w-0 flex-1 rounded-editorial text-left focus-visible:outline-2 focus-visible:outline-offset-2'

/** Bottom bar of the player on small screens. */
export function MobileBarView(props: Readonly<MobileBarViewProps>) {
  const text = (
    <>
      <span className="font-heading text-on-surface text-13 block truncate font-bold">
        {props.title}
      </span>
      {props.lyricLine || props.subtitle ? (
        <span
          data-lyric-line={props.lyricLine ? '' : undefined}
          className="text-on-surface-muted data-lyric-line:text-brand-300 block truncate text-xs"
        >
          {props.lyricLine ?? props.subtitle}
        </span>
      ) : null}
    </>
  )
  return (
    <section
      data-mobile-bar
      aria-label={clientText('Player')}
      onPointerDown={props.onPointerDown}
      onPointerUp={props.onPointerUp}
      className="border-border-strong bg-surface-raised fixed inset-x-0 bottom-[var(--bottom-nav-lift,0px)] z-30 touch-none border-t-2 pb-[var(--bottom-safe,env(safe-area-inset-bottom))] transition-[bottom] duration-200 ease-out motion-reduce:transition-none md:hidden"
    >
      {props.banner}
      <div className="h-[3px] bg-neutral-700">
        <div
          style={{ '--progress': `${props.progress * 100}%` } as never}
          className="bg-brand-700 h-full w-(--progress)"
        />
      </div>
      <div className="flex h-14 items-center gap-2.5 pr-0.5 pl-2">
        <span
          data-mini-media
          className={`bg-surface relative shrink-0 overflow-hidden ${THUMB_CLASS[props.thumb]}`}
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
        </span>
        {props.onExpand ? (
          <button
            type="button"
            aria-label={clientText('Open {title}', { title: props.title })}
            onClick={props.onExpand}
            className={`${TITLE} cursor-pointer`}
          >
            {text}
          </button>
        ) : (
          <div className={TITLE}>{text}</div>
        )}
        <MobileBarControls {...props} />
      </div>
    </section>
  )
}
