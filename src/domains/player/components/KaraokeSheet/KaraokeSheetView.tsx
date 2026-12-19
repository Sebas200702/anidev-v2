/**
 * KaraokeSheetView — full-screen karaoke on phones, presentational.
 *
 * @module domains/player/components/KaraokeSheet/KaraokeSheetView
 * @remarks
 * music.html FIG. 14: a close button, the lyric view (language toggles and
 * lines, supplied as `children`) and minimal controls under it (timeline,
 * previous, play, next). Swiping down on the header closes it. Hidden from
 * `md`, where fullscreen takes over.
 */
import { useElementKeys } from '@player/components/QueueDrawer/use-element-keys'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { Timeline } from '@player/components/Timeline'
import {
  IconChevronDown,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
} from '@tabler/icons-react'
import type { PlaybackStatus } from '@player/types'
import { useEffect, useRef } from 'react'
import type { PointerEventHandler, ReactNode } from 'react'

/** Props of {@link KaraokeSheetView}. */
export interface KaraokeSheetViewProps {
  title: string
  artist?: string
  status: PlaybackStatus
  position: number
  duration: number
  positionLabel: string
  durationLabel: string
  /** The lyric view; it fills the space between header and controls. */
  children: ReactNode
  onClose: () => void
  onToggle: () => void
  onSeek: (seconds: number) => void
  onPrevious: () => void
  onNext: () => void
  /** Something follows the current item (default `true`). */
  canNext?: boolean
  /** Draws the sheet in flow at phone size (the showcase). */
  isPreview?: boolean
  onPointerDown?: PointerEventHandler<HTMLElement>
  onPointerUp?: PointerEventHandler<HTMLElement>
}

const BIG =
  'focus-visible:outline-focus grid size-14 cursor-pointer place-items-center rounded-editorial text-neutral-50 hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent'

/** Sheet over the page: lyrics first, controls at the bottom. */
export function KaraokeSheetView(props: Readonly<KaraokeSheetViewProps>) {
  const isPlaying = props.status === 'playing'
  const sheetRef = useRef<HTMLDialogElement>(null)
  // Escape is handled on the dialog, so focus has to start inside it.
  useEffect(() => {
    if (!props.isPreview) sheetRef.current?.focus()
  }, [props.isPreview])
  useElementKeys(sheetRef, (event) => {
    if (event.key === 'Escape') props.onClose()
  })
  return (
    <dialog
      open
      ref={sheetRef}
      tabIndex={-1}
      aria-modal="true"
      aria-label="Fullscreen lyrics"
      data-karaoke-sheet
      className={`on-media bg-surface m-0 flex max-h-none flex-col text-inherit outline-none pb-[env(safe-area-inset-bottom)] ${
        props.isPreview
          ? 'border-border-strong relative h-[640px] w-[390px] max-w-full overflow-hidden border-2'
          : 'fixed inset-0 z-110 h-auto w-auto max-w-none md:hidden'
      }`}
    >
      <header
        onPointerDown={props.onPointerDown}
        onPointerUp={props.onPointerUp}
        className="flex touch-none items-center gap-2 px-2 pt-[max(0.25rem,env(safe-area-inset-top))]"
      >
        <button
          type="button"
          aria-label="Close lyrics"
          className={QUIET_CLASS}
          onClick={props.onClose}
        >
          <IconChevronDown
            aria-hidden="true"
            className="size-6"
            strokeWidth={1.75}
          />
        </button>
        <div className="min-w-0 flex-1">
          <p className="font-heading text-on-surface truncate text-sm font-bold">
            {props.title}
          </p>
          {props.artist ? (
            <p className="text-on-surface-muted truncate text-xs">
              {props.artist}
            </p>
          ) : null}
        </div>
      </header>
      <div className="relative min-h-0 flex-1">{props.children}</div>
      <div className="flex flex-col gap-1 px-4 pb-3">
        <Timeline
          position={props.position}
          duration={props.duration}
          onSeek={props.onSeek}
        />
        <div className="font-label flex justify-between text-xs text-neutral-300 tabular-nums">
          <span>{props.positionLabel}</span>
          <span>{props.durationLabel}</span>
        </div>
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label="Previous"
            className={BIG}
            onClick={props.onPrevious}
          >
            <IconPlayerSkipBackFilled aria-hidden="true" className="size-7" />
          </button>
          <button
            type="button"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className={BIG}
            onClick={props.onToggle}
          >
            {isPlaying ? (
              <IconPlayerPauseFilled aria-hidden="true" className="size-8" />
            ) : (
              <IconPlayerPlayFilled aria-hidden="true" className="size-8" />
            )}
          </button>
          <button
            type="button"
            aria-label="Next"
            disabled={props.canNext === false}
            className={BIG}
            onClick={props.onNext}
          >
            <IconPlayerSkipForwardFilled
              aria-hidden="true"
              className="size-7"
            />
          </button>
        </div>
      </div>
    </dialog>
  )
}
