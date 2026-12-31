/**
 * ImmersiveTopBar — exit, title, the gear and the queue over the page
 * while reading fullscreen.
 *
 * @module domains/player/components/MangaReader/ImmersiveTopBar
 * @remarks Exit, the series and chapter, then the gear (the same settings
 * aside, over the page) and the queue.
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconArrowLeft, IconPlaylist, IconSettings } from '@tabler/icons-react'
import { ICON_BUTTON, TOP_SCRIM } from './immersive-styles'

export interface ImmersiveTopBarProps {
  title: string
  chapterLabel: string
  isSettingsOpen: boolean
  onExit: () => void
  onSettings: () => void
  onQueue: () => void
}

export function ImmersiveTopBar(props: Readonly<ImmersiveTopBarProps>) {
  return (
    <div data-manga-immersive-top className={TOP_SCRIM}>
      <button
        type="button"
        aria-label={clientText('Exit immersive mode')}
        className={ICON_BUTTON}
        onClick={props.onExit}
      >
        <IconArrowLeft aria-hidden="true" className="size-5" />
      </button>
      <div className="ml-1 flex min-h-11 min-w-0 flex-1 flex-col justify-center">
        <b className="font-label truncate text-sm font-bold text-neutral-50">
          {props.title}
        </b>
        <span className="font-label text-brand-300 text-10 truncate tracking-[0.2em] uppercase">
          {props.chapterLabel}
        </span>
      </div>
      <button
        type="button"
        aria-label={clientText('Settings')}
        aria-haspopup="dialog"
        aria-expanded={props.isSettingsOpen}
        data-settings-trigger
        className={`${ICON_BUTTON} aria-expanded:text-brand-300`}
        onClick={props.onSettings}
      >
        <IconSettings aria-hidden="true" className="size-5" />
      </button>
      <button
        type="button"
        aria-label={clientText('Queue')}
        className={`${ICON_BUTTON} max-sm:hidden`}
        onClick={props.onQueue}
      >
        <IconPlaylist aria-hidden="true" className="size-5" />
      </button>
    </div>
  )
}
