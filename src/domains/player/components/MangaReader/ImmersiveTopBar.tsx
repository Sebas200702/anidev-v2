/**
 * ImmersiveTopBar — back, title, language, reading, settings, queue and
 * fullscreen over the page while reading fullscreen (mockup FIG. 09).
 *
 * @module domains/player/components/MangaReader/ImmersiveTopBar
 * @remarks
 * Presentational. The language and reading popovers open downward from
 * their buttons; the parent supplies them as nodes.
 */
import {
  IconAdjustmentsHorizontal,
  IconArrowLeft,
  IconBook,
  IconLanguage,
  IconMaximize,
  IconPlaylist,
} from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { MobileMoreMenu } from './MobileMoreMenu'
import { ICON_BUTTON, LABEL_BUTTON, TOP_SCRIM } from './immersive-styles'

/** Props of {@link ImmersiveTopBar}. */
export interface ImmersiveTopBarProps {
  title: string
  chapterLabel: string
  language: string
  isLanguageOpen: boolean
  /** Only one language exists: the button says so instead of opening. */
  isLanguageLocked?: boolean
  isReadingOpen: boolean
  isSettingsOpen: boolean
  languageMenu: ReactNode
  readingMenu: ReactNode
  onExit: () => void
  onLanguage: () => void
  onReading: () => void
  onSettings: () => void
  onQueue: () => void
}

/** Top chrome of the fullscreen reader. */
export function ImmersiveTopBar(props: Readonly<ImmersiveTopBarProps>) {
  return (
    <div data-manga-immersive-top className={TOP_SCRIM}>
      <button
        type="button"
        aria-label="Exit fullscreen"
        className={ICON_BUTTON}
        onClick={props.onExit}
      >
        <IconArrowLeft aria-hidden="true" className="size-5" />
      </button>
      <div className="ml-1 flex min-h-11 min-w-0 flex-1 flex-col justify-center">
        <b className="font-label truncate text-sm font-bold text-neutral-50">
          {props.title}
        </b>
        <span className="font-label text-brand-300 truncate text-[10px] tracking-[0.2em] uppercase">
          {props.chapterLabel}
        </span>
      </div>
      <div className="relative">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={props.isLanguageOpen}
          aria-label="Chapter language"
          aria-disabled={props.isLanguageLocked}
          title={
            props.isLanguageLocked ? 'Only one language available' : undefined
          }
          className={LABEL_BUTTON}
          onClick={() => !props.isLanguageLocked && props.onLanguage()}
        >
          <IconLanguage aria-hidden="true" className="size-4" />
          <span className="max-sm:hidden">Language</span>
          <b className="font-normal text-neutral-50">
            {props.language.toUpperCase()}
          </b>
        </button>
        {props.languageMenu}
      </div>
      <div className="relative">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={props.isReadingOpen}
          aria-label="Reading"
          className={`${ICON_BUTTON} max-sm:hidden`}
          onClick={props.onReading}
        >
          <IconBook aria-hidden="true" className="size-5" />
        </button>
        {props.readingMenu}
      </div>
      <button
        type="button"
        aria-label="Reading settings"
        aria-pressed={props.isSettingsOpen}
        className={`${ICON_BUTTON} max-sm:hidden`}
        onClick={props.onSettings}
      >
        <IconAdjustmentsHorizontal aria-hidden="true" className="size-5" />
      </button>
      <button
        type="button"
        aria-label="Queue"
        className={`${ICON_BUTTON} max-sm:hidden`}
        onClick={props.onQueue}
      >
        <IconPlaylist aria-hidden="true" className="size-5" />
      </button>
      <button
        type="button"
        aria-label="Fullscreen"
        className={`${ICON_BUTTON} max-sm:hidden`}
        onClick={props.onExit}
      >
        <IconMaximize aria-hidden="true" className="size-5" />
      </button>
      <MobileMoreMenu
        items={[
          { label: 'Reading', onSelect: props.onReading },
          { label: 'Settings', onSelect: props.onSettings },
          { label: 'Queue', onSelect: props.onQueue },
          { label: 'Exit fullscreen', onSelect: props.onExit },
        ]}
      />
    </div>
  )
}
