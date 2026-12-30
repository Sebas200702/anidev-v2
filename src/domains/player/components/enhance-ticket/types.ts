/**
 * Model of the image enhancement setting, as the settings aside reads it.
 *
 * @module domains/player/components/enhance-ticket/types
 */
import type {
  EnhanceChoice,
  EnhanceMenuModel,
} from '@player/utils/enhance-menu'

export interface EnhanceTicketProps {
  value: string
  /** The canvas is on screen. */
  isActive: boolean
  /** A page is rendering. */
  isPending?: boolean
  /** Why the original is shown instead of the enhanced copy. */
  notice?: string | null
  menu: EnhanceMenuModel
  onChoose: (choice: EnhanceChoice) => void
  /** Set while the filters wait for the charger. */
  onUseOnBattery?: () => void
}
