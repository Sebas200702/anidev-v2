/**
 * MobileBarView — the 56 px bottom bar that replaces the mini card on small
 * screens, presentational.
 *
 * @module domains/player/components/MobileBar/MobileBarView
 * @remarks
 * Thumbnail by kind (video 64×36, audio 40×40, manga 32×44), 44 px buttons;
 * the title opens the item's page. Swipes arrive as pointer handlers.
 */
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipForwardFilled,
  IconPlaylist,
  IconX,
} from '@tabler/icons-react'
import type { PlaybackStatus } from '@player/types'
import type { PointerEventHandler } from 'react'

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
  status: PlaybackStatus
  /** 0-1. */
  progress: number
  onToggle: () => void
  onNext: () => void
  onQueue: () => void
  onClose: () => void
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

const BUTTON =
  'focus-visible:outline-focus grid size-11 shrink-0 cursor-pointer place-items-center rounded-editorial text-neutral-200 hover:bg-white/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2'

const TITLE =
  'focus-visible:outline-focus min-w-0 flex-1 rounded-editorial text-left focus-visible:outline-2 focus-visible:outline-offset-2'

/** Bottom bar of the player on small screens. */
export function MobileBarView(props: MobileBarViewProps) {
  const isPlaying = props.status === 'playing'
  const text = (
    <>
      <span className="font-heading text-on-surface block truncate text-[13px] font-bold">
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
    // biome-ignore lint/a11y/useSemanticElements: landmark that takes swipes
    <div
      data-mobile-bar
      role="region"
      aria-label="Reproductor"
      onPointerDown={props.onPointerDown}
      onPointerUp={props.onPointerUp}
      className="border-border-strong bg-surface-raised fixed inset-x-0 bottom-0 z-30 touch-none border-t-2 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="h-[3px] bg-neutral-700">
        <div
          style={{ '--progress': `${props.progress * 100}%` } as never}
          className="bg-brand-600 h-full w-(--progress)"
        />
      </div>
      <div className="flex h-14 items-center gap-2 pl-2">
        <span
          data-mini-media
          className={`bg-surface relative shrink-0 overflow-hidden rounded-editorial ${THUMB_CLASS[props.thumb]}`}
        >
          {props.artworkUrl ? (
            <img
              src={props.artworkUrl}
              alt=""
              className="size-full object-cover"
            />
          ) : null}
        </span>
        {props.onExpand ? (
          <button
            type="button"
            aria-label={`Abrir ${props.title}`}
            onClick={props.onExpand}
            className={`${TITLE} cursor-pointer`}
          >
            {text}
          </button>
        ) : (
          <div className={TITLE}>{text}</div>
        )}
        <button
          type="button"
          aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
          className={BUTTON}
          onClick={props.onToggle}
        >
          {isPlaying ? (
            <IconPlayerPauseFilled aria-hidden="true" className="size-6" />
          ) : (
            <IconPlayerPlayFilled aria-hidden="true" className="size-6" />
          )}
        </button>
        <button
          type="button"
          aria-label="Siguiente"
          className={BUTTON}
          onClick={props.onNext}
        >
          <IconPlayerSkipForwardFilled aria-hidden="true" className="size-6" />
        </button>
        <button
          type="button"
          aria-label="Ver la cola"
          className={BUTTON}
          onClick={props.onQueue}
        >
          <IconPlaylist aria-hidden="true" className="size-6" strokeWidth={2} />
        </button>
        <button
          type="button"
          aria-label="Cerrar reproductor"
          className={BUTTON}
          onClick={props.onClose}
        >
          <IconX aria-hidden="true" className="size-6" strokeWidth={2} />
        </button>
      </div>
    </div>
  )
}
