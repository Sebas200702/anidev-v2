/**
 * What one person may do in a room.
 *
 * @module domains/party/policies/permissions/policy
 * @remarks
 * Pure and shared with the client, so the interface shows exactly what the
 * server would answer. The host may do everything; anyone else has their
 * role's levels, with their own changes on top.
 */
import { PARTY_PERMISSIONS, levelsOf } from '@party/constants'
import type {
  PartyMemberRole,
  PartyPermission,
  PartyPermissionLevels,
  PartyPermissionOverrides,
  PartyRolePermissions,
} from '@party/types'

/** The level of every permission; one the room does not mention is blocked. */
export const resolvePermissions = (
  role: PartyMemberRole,
  room: PartyRolePermissions,
  overrides: PartyPermissionOverrides = {}
): PartyPermissionLevels => {
  if (role === 'host') return levelsOf('allow')
  const levels = levelsOf('block')
  for (const name of PARTY_PERMISSIONS)
    levels[name] = overrides[name] ?? room[role][name] ?? 'block'
  return levels
}

/** The person's permissions whose level differs from their role's. */
export const changedPermissions = (
  role: PartyMemberRole,
  room: PartyRolePermissions,
  overrides: PartyPermissionOverrides
): PartyPermission[] => {
  if (role === 'host') return []
  return PARTY_PERMISSIONS.filter(
    (name) =>
      overrides[name] !== undefined && overrides[name] !== room[role][name]
  )
}
