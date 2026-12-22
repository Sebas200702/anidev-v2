/**
 * Requests about the people of a room and what they may do.
 *
 * @module domains/party/schemas/member-request-schema
 */
import { z } from 'zod'
import {
  chatModeSchema,
  permissionSchema,
  rolePermissionsSchema,
} from './permission-schema'
import { codeParams, emptyObject, noBody } from './room-request-schema'

const userId = z.string().min(1).max(128)
const memberParams = codeParams.extend({ userId })

/**
 * `{ role }` changes the role; `{ overrides }` replaces the person's changes;
 * `{ canChat }` lets them write in the chat or mutes them.
 */
export const updatePartyMemberRequestSchema = z.object({
  params: memberParams,
  query: emptyObject,
  body: z.union([
    z.object({ role: z.enum(['dj', 'listener']) }).strict(),
    z
      .object({ overrides: z.partialRecord(permissionSchema, z.boolean()) })
      .strict(),
    z.object({ canChat: z.boolean() }).strict(),
  ]),
})

export const partyMemberRequestSchema = z.object({
  params: memberParams,
  query: emptyObject,
  body: noBody,
})

export const transferPartyHostRequestSchema = z.object({
  params: codeParams,
  query: emptyObject,
  body: z.object({ userId }).strict(),
})

export const updatePartyRoomRequestSchema = z.object({
  params: codeParams,
  query: emptyObject,
  body: z
    .object({
      rolePermissions: rolePermissionsSchema.optional(),
      chatMode: chatModeSchema.optional(),
    })
    .strict()
    .refine((body) => body.rolePermissions || body.chatMode, {
      message: 'Nothing to change',
    }),
})

/** What a member may ask for when they cannot do it themselves. */
export const askPartyRequestSchema = z.object({
  params: codeParams,
  query: emptyObject,
  body: z.object({ permission: z.enum(['play', 'skip']) }).strict(),
})

export type UpdatePartyMemberBody = z.infer<
  typeof updatePartyMemberRequestSchema
>['body']
export type UpdatePartyRoomBody = z.infer<
  typeof updatePartyRoomRequestSchema
>['body']
export type PartyAsk = z.infer<
  typeof askPartyRequestSchema
>['body']['permission']
