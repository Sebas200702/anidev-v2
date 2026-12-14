/**
 * ControlBar — the control block every player shares under its frame.
 *
 * @module domains/player/components/ControlBar/ControlBar
 * @remarks
 * Mockup "Anatomía común" D: the hero row (play and time, or next page and
 * pages for manga), the meta line, then one icon row whose right end is
 * fixed — the kind's own icons, a separator, the gear and fullscreen. What
 * is touched while watching or listening goes in the row; what is set once
 * (language, quality, version, reading, background) lives in the settings
 * aside the gear opens. `extra` holds the legacy tickets until the aside
 * replaces them.
 */
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { IconArrowsMaximize, IconSettings } from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { MetaLine, type MetaLineProps } from './MetaLine'

export interface ControlBarProps {
  /** First row: hero button, time or pages, timeline. */
  hero: ReactNode
  meta: MetaLineProps
  /** The kind's own icons, left of the separator. */
  own: ReactNode
  /** Left side of the icon row (legacy tickets until the aside lands). */
  extra?: ReactNode
  onSettings: () => void
  isSettingsOpen?: boolean
  /** Omitted when the kind has no fullscreen. */
  onFullscreen?: () => void
  /** Data attribute naming the kind's bar, for tests and styles. */
  dataName?: string
}

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

export function ControlBar(props: Readonly<ControlBarProps>) {
  return (
    <div
      className="@container flex flex-col gap-3"
      {...(props.dataName ? { [`data-${props.dataName}`]: '' } : {})}
    >
      {props.hero}
      <MetaLine {...props.meta} />
      <div className="mt-0.5 flex flex-wrap items-center gap-2.5">
        {props.extra}
        <span className="ml-auto flex items-center gap-0.5 max-md:mr-[4.5rem]">
          {props.own}
          <i
            aria-hidden="true"
            data-bar-divider
            className="mx-1.5 h-5 w-px bg-neutral-700"
          />
          <button
            type="button"
            aria-label="Settings"
            aria-haspopup="dialog"
            aria-expanded={props.isSettingsOpen ?? false}
            data-settings-trigger
            className={QUIET_CLASS}
            onClick={props.onSettings}
          >
            <IconSettings {...ICON} />
          </button>
          {props.onFullscreen ? (
            <button
              type="button"
              aria-label="Fullscreen"
              className={QUIET_CLASS}
              onClick={props.onFullscreen}
            >
              <IconArrowsMaximize {...ICON} />
            </button>
          ) : null}
        </span>
      </div>
    </div>
  )
}
