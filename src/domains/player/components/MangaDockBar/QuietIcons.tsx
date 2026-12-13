/**
 * QuietIcons — the quiet icon buttons ending the docked manga bar's ticket row.
 *
 * @module domains/player/components/MangaDockBar/QuietIcons
 * @remarks
 * Thumbnails, queue, reading settings and fullscreen.
 */
import {
  IconAdjustmentsHorizontal,
  IconLayoutGrid,
  IconMaximize,
  IconPlaylist,
} from '@tabler/icons-react'
import { QUIET } from './constants'

/** Props of {@link QuietIcons}. */
export interface QuietIconsProps {
  isTrayOpen: boolean
  isImmersive: boolean
  onTray: () => void
  onQueue: () => void
  onSettings: () => void
  onFullscreen: () => void
}

/** Quiet icon buttons, pushed to the end of the row. */
export function QuietIcons(props: Readonly<QuietIconsProps>) {
  return (
    <span className="ml-auto flex items-center gap-0.5 max-md:mr-[4.5rem]">
      <button
        type="button"
        aria-label="Thumbnails"
        aria-pressed={props.isTrayOpen}
        className={QUIET}
        onClick={props.onTray}
      >
        <IconLayoutGrid
          aria-hidden="true"
          className="size-5"
          strokeWidth={1.75}
        />
      </button>
      <button
        type="button"
        aria-label="Queue"
        className={QUIET}
        onClick={props.onQueue}
      >
        <IconPlaylist
          aria-hidden="true"
          className="size-5"
          strokeWidth={1.75}
        />
      </button>
      <button
        type="button"
        aria-label="Reading settings"
        className={QUIET}
        onClick={props.onSettings}
      >
        <IconAdjustmentsHorizontal
          aria-hidden="true"
          className="size-5"
          strokeWidth={1.75}
        />
      </button>
      <button
        type="button"
        aria-label="Fullscreen"
        aria-pressed={props.isImmersive}
        className={QUIET}
        onClick={props.onFullscreen}
      >
        <IconMaximize
          aria-hidden="true"
          className="size-5"
          strokeWidth={1.75}
        />
      </button>
    </span>
  )
}
