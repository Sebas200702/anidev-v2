/**
 * Permission names, per-role levels and the chat's mode as clients send them.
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

/** Some permissions with their level. */
export const permissionLevelsSchema = z.partialRecord(
  permissionSchema,
  z.enum(['allow', 'ask', 'block'])
)

/** The roles to change; a role or permission left out keeps what it had. */
export const rolePermissionsSchema = z
  .object({ dj: permissionLevelsSchema, listener: permissionLevelsSchema })
  .partial()
  .strict()
