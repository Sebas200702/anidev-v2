/**
 * ControlBar — the control block every player shares under its frame.
 *
 * @module domains/player/components/ControlBar/ControlBar
 * @remarks
 * One row, as each kind's mockup figure draws it: the hero, the time, the
 * timeline, the end time, then the kind's icons — the playback controls, a
 * separator, the rest with the gear where the figure puts it — and
 * fullscreen last. The meta line goes below. Where the bar is narrow (a phone,
 * or next to the queue on a small laptop) the row keeps play,
 * `12:48 / 24:00`, the icons, the gear and fullscreen, and the timeline
 * becomes a strip above it. A passing notice is a chip on the frame.
 */
import { clientText } from '@shared/i18n/translate/client'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { RoomStrip } from '@player/components/RoomStrip'
import { WatchTogether } from '@player/components/WatchTogether'
import { IconArrowsMaximize } from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { FrameNotice } from './FrameNotice'
import { GearButton } from './GearButton'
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
  /** Heading of the watch-together card (default: this very second). */
  togetherTitle?: string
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
  'font-label min-w-11 text-13 tracking-[0.06em] tabular-nums max-sm:min-w-0 max-sm:text-11'

export function ControlBar(props: Readonly<ControlBarProps>) {
  return (
    <div
      className="@container flex flex-col gap-2.5"
      {...(props.dataName ? { [`data-${props.dataName}`]: '' } : {})}
    >
      <RoomStrip isDocked />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 max-sm:gap-x-1 @2xl:h-14">
        {props.hero}
        <span
          className={`${TIME} text-neutral-200 max-sm:ml-2 @max-2xl:min-w-0`}
        >
          {props.position}
          <span className="text-neutral-500 @2xl:hidden">
            {' '}
            / {props.duration}
          </span>
        </span>
        <div className="flex min-w-0 flex-1 @max-2xl:order-first @max-2xl:basis-full">
          {props.timeline}
        </div>
        <span className={`${TIME} text-right text-neutral-300 @max-2xl:hidden`}>
          {props.duration}
        </span>
        <span className="flex items-center gap-0.5 pl-1.5 @max-2xl:ml-auto @max-2xl:pl-0">
          {props.transport}
          <i
            aria-hidden="true"
            data-bar-divider
            className="mx-1.5 h-5 w-px bg-neutral-700 max-sm:mx-1"
          />
          {props.beforeGear}
          {/* Only where the row has room: a wrapped icon covers the meta line. */}
          <span
            className={`sm:@max-2xl:hidden ${props.beforeGear ? 'max-sm:hidden' : ''}`}
          >
            <WatchTogether
              title={
                props.togetherTitle ??
                clientText('Bring people to {title}', {
                  title: props.position,
                })
              }
            />
          </span>
          <GearButton
            isOpen={props.isSettingsOpen}
            onClick={props.onSettings}
          />
          {props.afterGear}
          {props.onFullscreen ? (
            <button
              type="button"
              aria-label={props.fullscreenLabel ?? clientText('Fullscreen')}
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
