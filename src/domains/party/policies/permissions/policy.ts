/**
 * What one person may do in a room.
 *
 * @module domains/party/policies/permissions/policy
 * @remarks
 * Pure and shared with the client, so the interface locks exactly what the
 * server would refuse. The host has every permission; anyone else has their
 * role's, with their own changes on top.
 */
import { PARTY_PERMISSIONS } from '@party/constants'
import type {
  PartyMemberRole,
  PartyPermission,
  PartyPermissionOverrides,
  PartyRolePermissions,
} from '@party/types'

/** Permissions of `role` in a room, before one person's changes. */
const fromRole = (
  role: PartyMemberRole,
  room: PartyRolePermissions
): ReadonlySet<PartyPermission> =>
  new Set(role === 'host' ? PARTY_PERMISSIONS : room[role])

/** Everything the person may do, in the order the interface lists it. */
export const resolvePermissions = (
  role: PartyMemberRole,
  room: PartyRolePermissions,
  overrides: PartyPermissionOverrides = {}
): PartyPermission[] => {
  if (role === 'host') return [...PARTY_PERMISSIONS]
  const granted = fromRole(role, room)
  return PARTY_PERMISSIONS.filter(
    (permission) => overrides[permission] ?? granted.has(permission)
  )
}

/** How many of the person's permissions differ from their role's. */
export const countOverrides = (
  role: PartyMemberRole,
  room: PartyRolePermissions,
  overrides: PartyPermissionOverrides
): number => {
  if (role === 'host') return 0
  const granted = fromRole(role, room)
  return PARTY_PERMISSIONS.filter(
    (permission) =>
      overrides[permission] !== undefined &&
      overrides[permission] !== granted.has(permission)
  ).length
}
