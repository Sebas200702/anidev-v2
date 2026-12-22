/**
 * Puts the host's changes on top of what the roles already may do.
 *
 * @module domains/party/services/room/merge-roles
 */
import type {
  PartyRolePermissions,
  PartyRolePermissionsChange,
} from '@party/types'

export const mergeRoles = (
  current: PartyRolePermissions,
  change: PartyRolePermissionsChange = {}
): PartyRolePermissions => ({
  dj: { ...current.dj, ...change.dj },
  listener: { ...current.listener, ...change.listener },
})
