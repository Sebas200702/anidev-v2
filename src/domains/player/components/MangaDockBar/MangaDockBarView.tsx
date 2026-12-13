/**
 * MangaDockBarView — the docked manga reader bar, presentational.
 *
 * @module domains/player/components/MangaDockBar/MangaDockBarView
 * @remarks
 * Page-based editorial block (shared-patterns 15.6): hero "next page"
 * button following the reading direction, page counter, sectioned track,
 * metadata line with the dashed "next chapter" ticket, tickets, quiet icons.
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
import { renderBarMenus } from './bar-menus'
import { MetaRow } from './MetaRow'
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
  languageNotice?: string | null
  fit: FitMode
  zoomLabel: string
  metaLine: string
  hasNextChapter: boolean
  isTrayOpen: boolean
  isChaptersOpen: boolean
  hasChapters: boolean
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
  onTapZones?: () => void
  onTray: () => void
  onChapters: () => void
  onQueue: () => void
  onSettings: () => void
  onFullscreen: () => void
}

const HERO_ICONS = {
  left: IconArrowLeft,
  right: IconArrowRight,
  down: IconArrowDown,
} as const

/** Docked page-based control block. */
export function MangaDockBarView(props: Readonly<MangaDockBarViewProps>) {
  const [shown, total] = props.counter.split(' / ')
  const isLastPage =
    props.total > 0 && Number(shown?.split(/[–-]/).pop()) >= props.total
  const HeroIcon = HERO_ICONS[getHeroDirection(props.direction)]
  const menus = renderBarMenus(props)
  return (
    <div className="flex flex-col gap-3.5" data-manga-dock-bar>
      <div className="flex h-14 items-center gap-4 max-sm:h-12 max-sm:gap-3">
        <button
          type="button"
          aria-label="Next page"
          onClick={props.onNextPage}
          className="focus-visible:outline-focus bg-neutral-50 text-surface shadow-hard rounded-editorial grid size-14 shrink-0 cursor-pointer place-items-center border-2 border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 max-sm:size-12"
        >
          <HeroIcon aria-hidden="true" className="size-6" />
        </button>
        <span
          data-manga-counter
          className="font-label min-w-24 text-base tracking-[0.04em] whitespace-nowrap text-neutral-50 tabular-nums max-sm:min-w-0 max-sm:text-[13px]"
        >
          {shown}{' '}
          <i className="text-[13px] text-neutral-300 not-italic max-sm:text-[11px]">
            / {total}
          </i>
        </span>
        <PageTrack
          sections={props.sections}
          position={props.position}
          total={props.total}
          direction={props.direction}
          onSeek={props.onSeek}
        />
      </div>
      <MetaRow
        metaLine={props.metaLine}
        isLastPage={isLastPage}
        isChaptersOpen={props.isChaptersOpen}
        hasChapters={props.hasChapters}
        hasNextChapter={props.hasNextChapter}
        onChapters={props.onChapters}
        onNextChapter={props.onNextChapter}
      />
      <MangaTickets
        languageLabel={props.language.toUpperCase()}
        isLanguageLocked={props.languages.length < 2}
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
        onQueue={props.onQueue}
        onSettings={props.onSettings}
        onFullscreen={props.onFullscreen}
      />
    </div>
  )
}
