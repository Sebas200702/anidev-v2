/**
 * MangaTickets — the ticket row of the docked manga bar.
 *
 * @module domains/player/components/MangaDockBar/MangaTickets
 * @remarks
 * Language, direction, fit, zoom and enhancement tickets with icons, then
 * quiet icon buttons (thumbnails, settings, fullscreen). Each ticket opens
 * its popover, rendered by the parent next to it. The enhancement ticket is
 * shown but disabled until the filters ship.
 */
import {
  IconAdjustmentsHorizontal,
  IconArrowsMaximize,
  IconBook2,
  IconLanguage,
  IconLayoutGrid,
  IconMaximize,
  IconSparkles,
  IconZoomIn,
} from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { QUIET, TICKET } from './constants'

/** Props of {@link MangaTickets}. */
export interface MangaTicketsProps {
  languageLabel: string
  directionLabel: string
  fitLabel: string
  zoomLabel: string
  openMenu: string | null
  isTrayOpen: boolean
  isImmersive: boolean
  /** Popovers, positioned over their ticket. */
  menus: ReactNode
  onMenu: (menu: 'language' | 'reading' | 'fit') => void
  onResetZoom: () => void
  onTray: () => void
  onSettings: () => void
  onFullscreen: () => void
}

const ICON = 'size-4 text-neutral-300'

/** Tickets and quiet icons. */
export function MangaTickets(props: MangaTicketsProps) {
  const ticket = (
    menu: 'language' | 'reading' | 'fit',
    label: string,
    icon: ReactNode
  ) => (
    <button
      type="button"
      aria-haspopup="menu"
      aria-expanded={props.openMenu === menu}
      className={TICKET}
      onClick={() => props.onMenu(menu)}
    >
      {icon}
      {label}
    </button>
  )
  return (
    <div className="relative flex flex-wrap items-center gap-2.5">
      {ticket(
        'language',
        props.languageLabel,
        <IconLanguage aria-hidden="true" className={ICON} />
      )}
      {ticket(
        'reading',
        props.directionLabel,
        <IconBook2 aria-hidden="true" className={ICON} />
      )}
      {ticket(
        'fit',
        props.fitLabel,
        <IconArrowsMaximize aria-hidden="true" className={ICON} />
      )}
      <button
        type="button"
        aria-label="Restablecer zoom"
        className={TICKET}
        onClick={props.onResetZoom}
      >
        <IconZoomIn aria-hidden="true" className={ICON} />
        {props.zoomLabel}
      </button>
      <button
        type="button"
        disabled
        title="Disponible pronto"
        className={TICKET}
      >
        <IconSparkles aria-hidden="true" className={ICON} />
        Mejora
      </button>
      {props.menus}
      <span className="ml-auto flex items-center gap-0.5">
        <button
          type="button"
          aria-label="Miniaturas"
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
          aria-label="Ajustes de lectura"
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
          aria-label="Pantalla completa"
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
    </div>
  )
}
