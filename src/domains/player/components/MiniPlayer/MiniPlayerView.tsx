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
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import type { RoomAction } from '@player/services/room-session'
import type { PlaybackStatus } from '@player/types'
import type {
  KeyboardEventHandler,
  PointerEventHandler,
  ReactNode,
  Ref,
} from 'react'
import { MiniProgress } from './MiniProgress'
import { MiniTitleRow } from './MiniTitleRow'
import { MiniResizeHandle } from './MiniResizeHandle'
import { MiniTransport } from './MiniTransport'

/** Props of {@link MiniPlayerView}. */
export interface MiniPlayerViewProps {
  title: string
  subtitle?: string
  /** Line being sung; replaces the subtitle while a synced song plays. */
  lyricLine?: string
  artworkUrl?: string
  /** Card width in px (default 320); the media keeps 16:9. */
  width?: number
  /** Band above the media: the room the player belongs to. */
  banner?: ReactNode
  /** In a room: shared actions this person may not do. */
  locked?: readonly RoomAction[]
  status: PlaybackStatus
  /** Music buffers or switches: play/pause shows a ring. */
  isBusy?: boolean
  /** Audio/video toggle of a song, before the queue button. */
  modeToggle?: ReactNode
  /** 0-1. */
  progress: number
  positionLabel: string
  durationLabel: string
  /** Live-region text announcing the card's position after a move. */
  announcement?: string
  cardRef?: Ref<HTMLDivElement>
  onToggle: () => void
  onPrevious: () => void
  onNext: () => void
  /** Something follows the current item (default `true`). */
  canNext?: boolean
  /** `anchor`: the button pressed. */
  onClose?: (anchor: HTMLElement) => void
  /** What closing does, when it does more than that. */
  closeLabel?: string
  /** Present when the item has a page to go back to. */
  onExpand?: () => void
  /** Double click on the media: small / large. */
  onToggleSize?: () => void
  onResizeDown?: PointerEventHandler<HTMLButtonElement>
  onResizeKeyDown?: KeyboardEventHandler<HTMLButtonElement>
  /** Seeks to a 0-1 fraction of the item (pointer on the progress line). */
  onSeek?: (fraction: number) => void
  /** Steps the position one notch back or forward (arrow keys on the line). */
  onSeekBy?: (direction: 1 | -1) => void
  /** Focuses the page's queue column or opens the drawer. */
  onQueue: () => void
}

/** Floating mini-player card. */
export function MiniPlayerView(props: Readonly<MiniPlayerViewProps>) {
  const { status, progress } = props
  return (
    <section
      ref={props.cardRef}
      aria-label={clientText('Mini player')}
      data-mini-player
      style={{ '--mini-w': `${props.width ?? 320}px` } as never}
      className="group/mini border-border-strong bg-surface-raised shadow-lift focus-within:outline-focus fixed top-0 left-0 z-30 w-(--mini-w) touch-none max-md:hidden rounded-editorial border-2 will-change-transform focus-within:outline-2 data-settling:transition-transform data-settling:duration-200 data-settling:ease-out"
    >
      {props.banner}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: pointer shortcut; the resize handle has keys */}
      <div
        data-mini-drag
        data-mini-media
        onDoubleClick={props.onToggleSize}
        className="bg-surface relative aspect-video cursor-grab overflow-hidden active:cursor-grabbing"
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
      <MiniProgress
        progress={progress}
        onSeek={props.onSeek}
        onSeekBy={props.onSeekBy}
      />
      <MiniTitleRow
        title={props.title}
        subtitle={props.subtitle}
        lyricLine={props.lyricLine}
        onExpand={props.onExpand}
        onClose={props.onClose}
        closeLabel={props.closeLabel}
      />
      <MiniTransport
        status={status}
        isBusy={props.isBusy}
        modeToggle={props.modeToggle}
        positionLabel={props.positionLabel}
        durationLabel={props.durationLabel}
        onToggle={props.onToggle}
        onPrevious={props.onPrevious}
        onNext={props.onNext}
        canNext={props.canNext}
        locked={props.locked}
        onQueue={props.onQueue}
      />
      {props.onResizeDown ? (
        <MiniResizeHandle
          onPointerDown={props.onResizeDown}
          onKeyDown={props.onResizeKeyDown}
        />
      ) : null}
      <p aria-live="polite" className="sr-only">
        {props.announcement}
      </p>
    </section>
  )
}
