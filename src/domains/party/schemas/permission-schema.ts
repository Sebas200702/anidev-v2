/**
 * Permission names, per-role lists and the chat's mode as clients send them.
 *
 * @module domains/party/schemas/permission-schema
 */
import { PARTY_PERMISSIONS } from '@party/constants'
import type { PartyPermission } from '@party/types'
import { z } from 'zod'

export const permissionSchema = z.enum(
  PARTY_PERMISSIONS as readonly [PartyPermission, ...PartyPermission[]]
)

/** Who may write in the chat. */
export const chatModeSchema = z.enum(['everyone', 'picked', 'off'])

/** Repeats are dropped and the order is always the same. */
const permissionList = z
  .array(permissionSchema)
  .max(PARTY_PERMISSIONS.length)
  .transform((names) =>
    PARTY_PERMISSIONS.filter((name) => names.includes(name))
  )

/** The roles to change; a role left out keeps what it had. */
export const rolePermissionsSchema = z
  .object({ dj: permissionList, listener: permissionList })
  .partial()
  .strict()
