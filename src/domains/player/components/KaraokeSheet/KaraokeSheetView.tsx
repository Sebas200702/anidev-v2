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
import { clientText } from '@shared/i18n/translate/client'
import { useElementKeys } from '@player/components/QueueDrawer/use-element-keys'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { Timeline } from '@player/components/Timeline'
import { KaraokeTransport } from './KaraokeTransport'
import { IconChevronDown } from '@tabler/icons-react'
import type { PlaybackStatus } from '@player/types'
import {
  useEffect,
  useRef,
  type PointerEventHandler,
  type ReactNode,
} from 'react'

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

/** Sheet over the page: lyrics first, controls at the bottom. */
export function KaraokeSheetView(props: Readonly<KaraokeSheetViewProps>) {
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
      aria-label={clientText('Fullscreen lyrics')}
      data-karaoke-sheet
      className={`on-media bg-surface m-0 flex max-h-none flex-col text-inherit focus-visible:outline-none pb-[env(safe-area-inset-bottom)] ${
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
          aria-label={clientText('Close lyrics')}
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
        <KaraokeTransport
          status={props.status}
          canNext={props.canNext}
          onPrevious={props.onPrevious}
          onToggle={props.onToggle}
          onNext={props.onNext}
        />
      </div>
    </dialog>
  )
}
