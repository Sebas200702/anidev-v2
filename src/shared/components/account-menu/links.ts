/**
 * Menu entries with their icon component in place of the icon name.
 *
 * @module shared/components/account-menu/links
 */
import {
  IconAdjustments,
  IconLogin2,
  IconMailCheck,
  IconPalette,
  IconTicket,
  IconUserEdit,
  IconUserPlus,
} from '@components/icon/icons'
import type { AccountMenuEntry } from './types'

const ICONS = {
  userEdit: IconUserEdit,
  palette: IconPalette,
  adjustments: IconAdjustments,
  ticket: IconTicket,
  mailCheck: IconMailCheck,
  login2: IconLogin2,
  userPlus: IconUserPlus,
}

export const toLinks = (entries: readonly AccountMenuEntry[]) =>
  entries.map((entry) => ({
    ...entry,
    icon: ICONS[entry.icon],
  }))
