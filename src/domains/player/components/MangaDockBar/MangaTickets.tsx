/**
 * MangaTickets — the ticket row of the docked manga bar.
 *
 * @module domains/player/components/MangaDockBar/MangaTickets
 * @remarks
 * Language, direction, fit, zoom and enhancement tickets with icons, then
 * quiet icon buttons (thumbnails, queue, settings, fullscreen). Each ticket opens
 * its popover, rendered by the parent next to it. The enhancement ticket
 * (ENHANCE) opens its own menu.
 */
import {
  EnhanceTicket,
  type EnhanceTicketProps,
} from '@player/components/EnhanceTicket'
import {
  IconArrowsHorizontal,
  IconArrowsLeftRight,
  IconChevronDown,
  IconLanguage,
  IconZoomIn,
} from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { TICKET, TICKET_ON } from './constants'
import { QuietIcons } from './QuietIcons'

type TicketMenu = 'language' | 'reading' | 'fit'

/** Props of {@link MangaTickets}. */
export interface MangaTicketsProps {
  languageLabel: string
  /** Only one language exists: the ticket says so instead of opening. */
  isLanguageLocked: boolean
  directionLabel: string
  fitLabel: string
  zoomLabel: string
  openMenu: string | null
  isTrayOpen: boolean
  isImmersive: boolean
  enhance: EnhanceTicketProps
  /** Popover of each menu ticket, anchored under its ticket. */
  menus: Record<TicketMenu, ReactNode>
  onMenu: (menu: TicketMenu) => void
  onResetZoom: () => void
  onTray: () => void
  onQueue: () => void
  onSettings: () => void
  onFullscreen: () => void
}

const ICON = 'size-4 text-neutral-300 group-aria-expanded:text-editorial-ink'

/** Tickets and quiet icons. */
export function MangaTickets(props: Readonly<MangaTicketsProps>) {
  const ticket = (
    menu: 'language' | 'reading' | 'fit',
    label: string,
    icon: ReactNode,
    hasChevron = true
  ) => {
    const isLocked = menu === 'language' && props.isLanguageLocked
    return (
      <div className="relative">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={props.openMenu === menu}
          aria-disabled={isLocked}
          title={isLocked ? 'Only one language available' : undefined}
          className={TICKET}
          onClick={() => !isLocked && props.onMenu(menu)}
        >
          {icon}
          {label}
          {hasChevron ? (
            <IconChevronDown
              aria-hidden="true"
              className="size-3.5 text-neutral-300"
              strokeWidth={2}
            />
          ) : null}
        </button>
        {props.menus[menu]}
      </div>
    )
  }
  const isZoomed = props.zoomLabel !== '100%'
  return (
    <div className="relative flex flex-wrap items-center gap-2.5">
      {ticket(
        'language',
        props.languageLabel,
        <IconLanguage aria-hidden="true" className={ICON} strokeWidth={1.75} />
      )}
      {ticket(
        'reading',
        props.directionLabel,
        <IconArrowsLeftRight
          aria-hidden="true"
          className={ICON}
          strokeWidth={1.75}
        />,
        false
      )}
      {ticket(
        'fit',
        props.fitLabel,
        <IconArrowsHorizontal
          aria-hidden="true"
          className={ICON}
          strokeWidth={1.75}
        />
      )}
      <button
        type="button"
        aria-label="Reset zoom"
        className={`${TICKET} ${isZoomed ? TICKET_ON : ''}`}
        onClick={props.onResetZoom}
      >
        <IconZoomIn
          aria-hidden="true"
          className={`${ICON} ${isZoomed ? 'text-editorial-ink' : ''}`}
          strokeWidth={1.75}
        />
        {isZoomed ? <i className="bg-brand-300 size-1.5" /> : null}
        {props.zoomLabel}
      </button>
      <EnhanceTicket {...props.enhance} />
      <QuietIcons
        isTrayOpen={props.isTrayOpen}
        isImmersive={props.isImmersive}
        onTray={props.onTray}
        onQueue={props.onQueue}
        onSettings={props.onSettings}
        onFullscreen={props.onFullscreen}
      />
    </div>
  )
}
