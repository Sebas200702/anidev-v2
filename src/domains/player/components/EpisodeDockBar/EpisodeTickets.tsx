/**
 * EpisodeTickets — the SUB · ES / CALIDAD / MEJORA / VEL ticket row.
 *
 * @module domains/player/components/EpisodeDockBar/EpisodeTickets
 * @remarks
 * MEJORA is shown but disabled until the image filters are integrated; its
 * hint tells why in plain words. Menus open downward.
 */
import {
  toggleSubtitlePanel,
  useSubtitlePanelOpen,
} from '@player/components/SubtitleOverlay'
import { TICKET_CLASS, TicketMenu } from '@player/components/TicketMenu'
import {
  IconBadgeCc,
  IconBadgeHd,
  IconGauge,
  IconSparkles,
  IconTextCaption,
} from '@tabler/icons-react'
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
  placement,
}: EpisodeTicketsProps) {
  const isStyleOpen = useSubtitlePanelOpen()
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
      <button
        type="button"
        aria-disabled="true"
        title="Disponible pronto"
        className={TICKET_CLASS}
      >
        <IconSparkles {...ICON} />
        <span className="text-neutral-400 max-sm:hidden">Mejora</span>
        <span>No</span>
      </button>
      <button
        type="button"
        aria-pressed={isStyleOpen}
        onClick={toggleSubtitlePanel}
        className={TICKET_CLASS}
      >
        <IconTextCaption {...ICON} />
        <span className="text-neutral-400 max-sm:hidden">Subtítulos</span>
        <span>Estilo</span>
      </button>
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
