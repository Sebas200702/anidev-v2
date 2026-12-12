/**
 * MangaDockBarView — the docked manga reader bar, presentational.
 *
 * @module domains/player/components/MangaDockBar/MangaDockBarView
 * @remarks
 * Page-based variant of the editorial block (shared-patterns 15.6): a hero
 * "next page" button whose arrow follows the reading direction, the mono
 * page counter, the sectioned page track, the metadata line with the dashed
 * "next chapter" ticket at its right end, then tickets and quiet icons.
 */
import {
  IconArrowDown,
  IconArrowLeft,
  IconArrowRight,
} from '@tabler/icons-react'
import type { EnhanceTicketProps } from '@player/components/EnhanceTicket'
import type { ReadingDirection, ReadingMode } from '@player/engines/manga'
import { getHeroDirection } from '@player/utils/manga-view'
import type { FitMode } from '@player/utils/manga-zoom'
import { FIT_TICKETS } from './constants'
import { FitMenu, LanguageMenu, ReadingMenu } from './MangaMenus'
import { MangaTickets } from './MangaTickets'
import { PageTrack } from './PageTrack'

/** Props of {@link MangaDockBarView}. */
export interface MangaDockBarViewProps {
  counter: string
  sections: readonly number[]
  position: number
  total: number
  direction: ReadingDirection
  mode: ReadingMode
  language: string
  languages: readonly string[]
  fit: FitMode
  zoomLabel: string
  metaLine: string
  hasNextChapter: boolean
  isTrayOpen: boolean
  isImmersive: boolean
  enhance: EnhanceTicketProps
  openMenu: 'language' | 'reading' | 'fit' | null
  onNextPage: () => void
  onSeek: (page: number) => void
  onNextChapter: () => void
  onMenu: (menu: 'language' | 'reading' | 'fit' | null) => void
  onMode: (mode: ReadingMode) => void
  onDirection: (direction: ReadingDirection) => void
  onLanguage: (language: string) => void
  onFit: (fit: FitMode) => void
  onResetZoom: () => void
  onTray: () => void
  onSettings: () => void
  onFullscreen: () => void
}

const HERO_ICONS = {
  left: IconArrowLeft,
  right: IconArrowRight,
  down: IconArrowDown,
} as const

/** Docked page-based control block. */
export function MangaDockBarView(props: MangaDockBarViewProps) {
  const [shown, total] = props.counter.split(' / ')
  const HeroIcon = HERO_ICONS[getHeroDirection(props.direction)]
  const close = () => props.onMenu(null)
  const menus = (
    <>
      {props.openMenu === 'language' ? (
        <LanguageMenu
          languages={props.languages}
          language={props.language}
          onClose={close}
          onPick={(code) => {
            close()
            props.onLanguage(code)
          }}
        />
      ) : null}
      {props.openMenu === 'reading' ? (
        <ReadingMenu
          mode={props.mode}
          direction={props.direction}
          onMode={props.onMode}
          onDirection={props.onDirection}
          onClose={close}
        />
      ) : null}
      {props.openMenu === 'fit' ? (
        <FitMenu fit={props.fit} onPick={props.onFit} onClose={close} />
      ) : null}
    </>
  )
  return (
    <div className="flex flex-col gap-3.5" data-manga-dock-bar>
      <div className="flex h-14 items-center gap-4 max-sm:h-12 max-sm:gap-3">
        <button
          type="button"
          aria-label="Página siguiente"
          onClick={props.onNextPage}
          className="focus-visible:outline-focus bg-neutral-50 text-surface shadow-hard rounded-editorial grid size-14 shrink-0 cursor-pointer place-items-center border-2 border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 max-sm:size-12"
        >
          <HeroIcon aria-hidden="true" className="size-6" />
        </button>
        <span
          data-manga-counter
          className="font-label min-w-16 text-[13px] text-neutral-200 tabular-nums max-sm:text-xs"
        >
          {shown} <i className="text-neutral-400 not-italic">/ {total}</i>
        </span>
        <PageTrack
          sections={props.sections}
          position={props.position}
          total={props.total}
          direction={props.direction}
          onSeek={props.onSeek}
        />
      </div>
      <p className="font-label flex justify-between gap-4 text-xs tracking-[0.2em] uppercase max-sm:text-[10px] max-sm:tracking-[0.14em]">
        <span className="truncate text-neutral-50">{props.metaLine}</span>
        <button
          type="button"
          disabled={!props.hasNextChapter}
          onClick={props.onNextChapter}
          className="focus-visible:outline-focus cursor-pointer border-b border-dashed border-neutral-500 text-neutral-300 uppercase hover:text-neutral-50 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Siguiente cap. →
        </button>
      </p>
      <MangaTickets
        languageLabel={props.language.toUpperCase()}
        directionLabel={
          props.direction === 'vertical' ? 'Vert' : props.direction
        }
        fitLabel={FIT_TICKETS[props.fit]}
        zoomLabel={props.zoomLabel}
        openMenu={props.openMenu}
        isTrayOpen={props.isTrayOpen}
        isImmersive={props.isImmersive}
        enhance={props.enhance}
        menus={menus}
        onMenu={(menu) => props.onMenu(props.openMenu === menu ? null : menu)}
        onResetZoom={props.onResetZoom}
        onTray={props.onTray}
        onSettings={props.onSettings}
        onFullscreen={props.onFullscreen}
      />
    </div>
  )
}
