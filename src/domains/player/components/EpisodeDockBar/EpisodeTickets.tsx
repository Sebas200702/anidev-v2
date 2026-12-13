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
import {
  toggleSubtitlePanel,
  useSubtitlePanelOpen,
} from '@player/components/SubtitleOverlay'
import { TICKET_CLASS, TicketMenu } from '@player/components/TicketMenu'
import {
  IconBadgeCc,
  IconBadgeHd,
  IconGauge,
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
  enhance: EnhanceTicketProps
  /** A source change is loading: the language and quality tickets pulse. */
  isSwitching?: boolean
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
  isSwitching,
  placement,
}: Readonly<EpisodeTicketsProps>) {
  const isStyleOpen = useSubtitlePanelOpen()
  return (
    <>
      <TicketMenu
        icon={<IconBadgeCc {...ICON} />}
        label="Subtitles"
        value={languageValue}
        isBusy={isSwitching}
        menuLabel="Language and subtitles"
        placement={placement}
      >
        <LanguageMenuContent {...language} />
      </TicketMenu>
      <TicketMenu
        icon={<IconBadgeHd {...ICON} />}
        label="Quality"
        value={qualityValue}
        isBusy={isSwitching}
        menuLabel="Quality"
        placement={placement}
      >
        <QualityMenuContent {...quality} />
      </TicketMenu>
      <EnhanceTicket {...enhance} placement={placement} />
      <button
        type="button"
        aria-label="Subtitle style"
        title="Subtitle style"
        aria-pressed={isStyleOpen}
        onClick={toggleSubtitlePanel}
        className={`${TICKET_CLASS} px-2.5 aria-pressed:border-brand-300 aria-pressed:bg-brand-950 aria-pressed:text-editorial-ink`}
      >
        <IconTextCaption {...ICON} />
      </button>
      <TicketMenu
        icon={<IconGauge {...ICON} />}
        label="Speed"
        value={`${rate.rate}×`}
        menuLabel="Speed"
        placement={placement}
      >
        <RateMenuContent {...rate} />
      </TicketMenu>
    </>
  )
}
