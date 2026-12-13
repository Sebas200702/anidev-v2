/**
 * EnhanceTicket — the MEJORA ticket and its menu (shared-patterns FIG. 27).
 *
 * @module domains/player/components/EnhanceTicket/EnhanceTicket
 * @remarks
 * Presentational. `MEJORA · NO` while off, the filter name with a `brand-300`
 * outline while on. The menu lists No, the quick presets, the filters, a
 * one-line hint for low-resolution sources and the link to the image
 * settings. Disabled rows say why in plain words.
 */
import { TicketMenu } from '@player/components/TicketMenu'
import type {
  EnhanceChoice,
  EnhanceMenuModel,
} from '@player/utils/enhance-menu'
import { IconSparkles } from '@tabler/icons-react'
import { EnhanceMenuContent } from './EnhanceMenuContent'

/** Props of {@link EnhanceTicket}. */
export interface EnhanceTicketProps {
  value: string
  /** The canvas is on screen. */
  isActive: boolean
  menu: EnhanceMenuModel
  onChoose: (choice: EnhanceChoice) => void
  onOpenSettings: () => void
  /** Menu direction; fullscreen opens upward. */
  placement?: 'bottom' | 'top'
}

/** Ticket plus dropdown. */
export function EnhanceTicket({
  value,
  isActive,
  menu,
  onChoose,
  onOpenSettings,
  placement,
}: EnhanceTicketProps) {
  return (
    <TicketMenu
      icon={<IconSparkles className="size-4" strokeWidth={1.75} />}
      label="Enhance"
      value={value}
      menuLabel="Image enhancement"
      isHighlighted={isActive}
      placement={placement}
    >
      <EnhanceMenuContent
        menu={menu}
        onChoose={onChoose}
        onOpenSettings={onOpenSettings}
      />
    </TicketMenu>
  )
}
