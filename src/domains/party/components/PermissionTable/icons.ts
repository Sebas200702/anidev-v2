/**
 * The drawing of each permission.
 *
 * @module domains/party/components/PermissionTable/icons
 */
import type { PartyPermission } from '@party/types'
import {
  IconArrowsHorizontal,
  IconArrowsSort,
  IconGauge,
  IconListDetails,
  IconPlayerPlay,
  IconPlayerTrackNext,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react'

export const PERMISSION_ICONS = {
  add: IconPlus,
  order: IconArrowsSort,
  remove: IconTrash,
  play: IconPlayerPlay,
  skip: IconPlayerTrackNext,
  pick: IconListDetails,
  seek: IconArrowsHorizontal,
  rate: IconGauge,
} satisfies Record<PartyPermission, unknown>
