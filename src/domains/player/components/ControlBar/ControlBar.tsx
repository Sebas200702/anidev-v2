/**
 * ControlBar — the control block every player shares under its frame.
 *
 * @module domains/player/components/ControlBar/ControlBar
 * @remarks
 * One row, as each kind's mockup figure draws it: the hero, the time, the
 * timeline, the end time, then the kind's icons — the playback controls, a
 * separator, the rest with the gear where the figure puts it — and
 * fullscreen last. The meta line goes below. On a phone the row keeps play,
 * `12:48 / 24:00`, the icons, the gear and fullscreen, and the timeline
 * becomes a strip above it. A passing notice is a chip on the frame.
 */
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { IconArrowsMaximize, IconSettings } from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { FrameNotice } from './FrameNotice'
import { MetaLine, type MetaLineProps } from './MetaLine'

export interface ControlBarProps {
  /** Hero button: play / pause, or next page. */
  hero: ReactNode
  /** Time, or the first page shown. */
  position: string
  /** End time, or the page count. */
  duration: string
  timeline: ReactNode
  /** Playback controls, left of the separator. */
  transport?: ReactNode
  /** Icons between the separator and the gear. */
  beforeGear?: ReactNode
  /** Icons between the gear and fullscreen. */
  afterGear?: ReactNode
  meta: MetaLineProps
  /** Passing notice, shown as a chip on the frame. */
  notice?: string
  isNoticeAccent?: boolean
  onSettings: () => void
  isSettingsOpen?: boolean
  /** Omitted when the kind has no fullscreen. */
  onFullscreen?: () => void
  fullscreenLabel?: string
  /** Data attribute naming the kind's bar, for tests and styles. */
  dataName?: string
}

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }
const TIME =
  'font-label min-w-11 text-[13px] tracking-[0.06em] tabular-nums max-sm:min-w-0 max-sm:text-[11px]'
const GEAR = `${QUIET_CLASS} group border-2 border-transparent aria-expanded:border-brand-300 aria-expanded:bg-brand-950 aria-expanded:text-brand-300`

export function ControlBar(props: Readonly<ControlBarProps>) {
  return (
    <div
      className="@container flex flex-col gap-2.5"
      {...(props.dataName ? { [`data-${props.dataName}`]: '' } : {})}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:h-14 max-sm:gap-x-1">
        {props.hero}
        <span className={`${TIME} text-neutral-200 max-sm:ml-2`}>
          {props.position}
          <span className="text-neutral-500 sm:hidden">
            {' '}
            / {props.duration}
          </span>
        </span>
        <div className="flex min-w-0 flex-1 max-sm:order-first max-sm:basis-full">
          {props.timeline}
        </div>
        <span className={`${TIME} text-right text-neutral-300 max-sm:hidden`}>
          {props.duration}
        </span>
        <span className="flex items-center gap-0.5 pl-1.5 max-sm:ml-auto max-sm:pl-0">
          {props.transport}
          <i
            aria-hidden="true"
            data-bar-divider
            className="mx-1.5 h-5 w-px bg-neutral-700 max-sm:mx-1"
          />
          {props.beforeGear}
          <button
            type="button"
            aria-label="Settings"
            aria-haspopup="dialog"
            aria-expanded={props.isSettingsOpen ?? false}
            data-settings-trigger
            className={GEAR}
            onClick={props.onSettings}
          >
            <IconSettings
              {...ICON}
              className="size-5 transition-transform group-aria-expanded:rotate-30 motion-reduce:transition-none"
            />
          </button>
          {props.afterGear}
          {props.onFullscreen ? (
            <button
              type="button"
              aria-label={props.fullscreenLabel ?? 'Fullscreen'}
              className={QUIET_CLASS}
              onClick={props.onFullscreen}
            >
              <IconArrowsMaximize {...ICON} />
            </button>
          ) : null}
        </span>
      </div>
      <MetaLine {...props.meta} />
      {props.notice ? (
        <FrameNotice text={props.notice} isAccent={props.isNoticeAccent} />
      ) : null}
    </div>
  )
}
