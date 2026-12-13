/**
 * EpisodeTickets — the SUB · ES / CALIDAD / MEJORA / VEL ticket row.
 *
 * @module domains/player/components/EpisodeDockBar/EpisodeTickets
 * @remarks
 * MEJORA opens its own menu (presets, filters, link to the image settings).
 * Menus open downward.
 */
import {
  EnhanceTicket,
  type EnhanceTicketProps,
} from '@player/components/EnhanceTicket'
import { TicketMenu } from '@player/components/TicketMenu'
import { IconBadgeCc, IconBadgeHd, IconGauge } from '@tabler/icons-react'
import {
  QualityMenuContent,
  type QualityMenuProps,
  RateMenuContent,
  type RateMenuProps,
} from './SimpleMenus'
import { LanguageMenuContent, type LanguageMenuProps } from './TicketMenus'

const ICON = {
  className: 'size-4',
  strokeWidth: 1.75,
  'aria-hidden': true,
} as const

/** Props of {@link EpisodeTickets}. */
export interface EpisodeTicketsProps {
  languageValue: string
  qualityValue: string
  language: LanguageMenuProps
  quality: QualityMenuProps
  rate: RateMenuProps
  enhance: EnhanceTicketProps
  /** Menu direction; fullscreen opens upward. */
  placement?: 'bottom' | 'top'
}

/** Ticket row of the docked episode bar. */
export function EpisodeTickets({
  languageValue,
  qualityValue,
  language,
  quality,
  rate,
  enhance,
  placement,
}: EpisodeTicketsProps) {
  return (
    <>
      <TicketMenu
        icon={<IconBadgeCc {...ICON} />}
        label=""
        value={languageValue}
        menuLabel="Idioma y subtítulos"
        placement={placement}
      >
        <LanguageMenuContent {...language} />
      </TicketMenu>
      <TicketMenu
        icon={<IconBadgeHd {...ICON} />}
        label="Calidad"
        value={qualityValue}
        menuLabel="Calidad"
        placement={placement}
      >
        <QualityMenuContent {...quality} />
      </TicketMenu>
      <EnhanceTicket {...enhance} placement={placement} />
      <TicketMenu
        icon={<IconGauge {...ICON} />}
        label="Vel"
        value={`${rate.rate}×`}
        menuLabel="Velocidad"
        placement={placement}
      >
        <RateMenuContent {...rate} />
      </TicketMenu>
    </>
  )
}
