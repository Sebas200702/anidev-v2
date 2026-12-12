/**
 * Request schemas of the party room API.
 *
 * @module domains/party/schemas/room-request-schema
 * @remarks
 * Shaped as `{ params, query, body }` for `withZodValidation`. The room `code`
 * is case-insensitive and normalized to upper case; codes never contain the
 * ambiguous characters excluded from {@link ROOM_CODE_ALPHABET}.
 */
import { z } from 'zod'
import {
  DEFAULT_ROOM_LIST_LIMIT,
  MAX_ROOM_LIST_LIMIT,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  ROOM_NAME_MAX_LENGTH,
  ROOM_NAME_MIN_LENGTH,
  ROOM_PASSWORD_MAX_LENGTH,
  ROOM_PASSWORD_MIN_LENGTH,
} from '@party/constants'

const emptyObject = z.object({}).optional().default({})
const noBody = z.unknown().optional()

const roomCode = z
  .string()
  .trim()
  .toUpperCase()
  .length(ROOM_CODE_LENGTH)
  .refine((code) =>
    [...code].every((char) => ROOM_CODE_ALPHABET.includes(char))
  )

const codeParams = z.object({ code: roomCode })

const password = z
  .string()
  .min(ROOM_PASSWORD_MIN_LENGTH)
  .max(ROOM_PASSWORD_MAX_LENGTH)

const createBody = z
  .object({
    name: z.string().trim().min(ROOM_NAME_MIN_LENGTH).max(ROOM_NAME_MAX_LENGTH),
    accessType: z.enum(['public', 'invite', 'password']).default('public'),
    password: password.optional(),
  })
  .strict()
  .refine((body) => (body.accessType === 'password') === !!body.password, {
    message: 'A password is required for, and only for, password rooms',
    path: ['password'],
  })

export const createPartyRoomRequestSchema = z.object({
  params: emptyObject,
  query: emptyObject,
  body: createBody,
})

export const listPartyRoomsRequestSchema = z.object({
  params: emptyObject,
  query: z
    .object({
      limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(MAX_ROOM_LIST_LIMIT)
        .default(DEFAULT_ROOM_LIST_LIMIT),
    })
    .default({ limit: DEFAULT_ROOM_LIST_LIMIT }),
  body: noBody,
})

export const partyRoomRequestSchema = z.object({
  params: codeParams,
  query: emptyObject,
  body: noBody,
})

export const joinPartyRoomRequestSchema = z.object({
  params: codeParams,
  query: emptyObject,
  body: z
    .object({ password: z.string().max(ROOM_PASSWORD_MAX_LENGTH).optional() })
    .strict()
    .nullish(),
})

export const setPartyRoleRequestSchema = z.object({
  params: codeParams.extend({ userId: z.string().min(1).max(128) }),
  query: emptyObject,
  body: z.object({ role: z.enum(['dj', 'listener']) }).strict(),
})
