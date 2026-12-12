/**
 * MiniPlayerView — the floating card, presentational.
 *
 * @module domains/player/components/MiniPlayer/MiniPlayerView
 * @remarks
 * Clean artwork or video on top, then two control rows (title and window
 * actions, then transport and time), as in the approved mockup. Elements
 * marked `data-mini-drag` start a drag; `data-mini-media` is the rect the
 * shell's media layer fills. No state lives here.
 */
import { IconGripVertical, IconX } from '@tabler/icons-react'
import type { PlaybackStatus } from '@player/types'
import type { KeyboardEventHandler, Ref } from 'react'
import { MINI_BUTTON, MiniTransport } from './MiniTransport'

/** Props of {@link MiniPlayerView}. */
export interface MiniPlayerViewProps {
  title: string
  subtitle?: string
  artworkUrl?: string
  status: PlaybackStatus
  /** 0-1. */
  progress: number
  positionLabel: string
  durationLabel: string
  /** Live-region text announcing the card's position after a move. */
  announcement?: string
  cardRef?: Ref<HTMLDivElement>
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>
  onToggle: () => void
  onPrevious: () => void
  onNext: () => void
  onClose: () => void
  /** Rendered only when the page has a queue column to focus. */
  onQueue?: () => void
}

/** Floating mini-player card. */
export function MiniPlayerView(props: MiniPlayerViewProps) {
  const { status, progress } = props
  return (
    // biome-ignore lint/a11y/useSemanticElements: a landmark region with keyboard move support
    <div
      ref={props.cardRef}
      role="region"
      aria-label="Mini-reproductor"
      data-mini-player
      onKeyDown={props.onKeyDown}
      className="border-border-strong bg-surface-raised shadow-lift focus-within:outline-focus fixed top-0 left-0 z-30 w-80 touch-none rounded-editorial border-2 will-change-transform focus-within:outline-2 data-settling:transition-transform data-settling:duration-200 data-settling:ease-out"
    >
      <div
        data-mini-drag
        data-mini-media
        className="bg-surface relative aspect-video cursor-grab overflow-hidden active:cursor-grabbing"
      >
        {props.artworkUrl ? (
          <img
            src={props.artworkUrl}
            alt=""
            className="size-full object-cover"
          />
        ) : null}
      </div>
      <div className="h-[3px] bg-neutral-700">
        <div
          style={{ '--progress': `${progress * 100}%` } as never}
          className="bg-brand-600 h-full w-(--progress)"
        />
      </div>
      <div className="flex items-center gap-1 px-1 pt-1.5">
        <span
          data-mini-drag
          aria-hidden="true"
          className="grid h-9 w-6 shrink-0 cursor-grab place-items-center text-neutral-500 hover:text-neutral-200"
        >
          <IconGripVertical className="size-5" strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-heading text-on-surface truncate text-[13px] font-bold">
            {props.title}
          </p>
          {props.subtitle ? (
            <p className="text-on-surface-muted truncate text-xs">
              {props.subtitle}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          aria-label="Cerrar reproductor"
          className={MINI_BUTTON}
          onClick={props.onClose}
        >
          <IconX aria-hidden="true" className="size-5" strokeWidth={2} />
        </button>
      </div>
      <MiniTransport
        status={status}
        positionLabel={props.positionLabel}
        durationLabel={props.durationLabel}
        onToggle={props.onToggle}
        onPrevious={props.onPrevious}
        onNext={props.onNext}
        onQueue={props.onQueue}
      />
      <p aria-live="polite" className="sr-only">
        {props.announcement}
      </p>
    </div>
  )
}
