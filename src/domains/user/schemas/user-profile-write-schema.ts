/**
 * Zod schemas for user profile write (create/update) API payloads.
 *
 * @module domains/user/schemas/user-profile-write-schema
 * @remarks
 * Boundary validators for `POST /api/user` and `PATCH /api/user/:userId`. Every
 * object is a {@link z.strictObject} so unrecognized `body`, `params`, or
 * `query` keys are rejected with a 400 instead of being silently stripped —
 * writes never persist fields the API does not model.
 *
 * @see {@link userProfileSchema} for the public read contract
 * @see {@link userService.createUserProfile}
 * @see {@link userService.updateUserProfile}
 */
import { toStoredMediaUrl } from '@utils/media-revision'
import { z } from 'zod'
import {
  familyNameField,
  pathIdField,
  personNameField,
} from '@shared/schemas/text-fields'
import { OLDEST_BIRTHDAY } from '@user/components/onboarding-profile/constants'
import { isAllowedAvatarUrl, resolveAvatarUrl } from '@user/utils/avatar-url'

/**
 * Identity-only profile fields that callers may write through the API.
 *
 * @remarks
 * Mirrors the public {@link userProfileSchema} identity surface (`name`,
 * `lastName`, `avatar`, `birthday`, `gender`). Preference and history fields
 * are intentionally excluded — those are governed by other endpoints that
 * land in a later change. Strict: unknown keys fail validation.
 * @see {@link userProfileSchema}
 * @see {@link createUserProfileSchema}
 * @see {@link updateUserProfileSchema}
 */
export const profileIdentitySchema = z.strictObject({
  name: personNameField,
  // `''` is allowed: one-word Google names are stored with an empty family name
  // and clients must be able to resend the profile they read.
  lastName: familyNameField,
  avatar: z
    .string()
    .transform(resolveAvatarUrl)
    .transform(toStoredMediaUrl)
    .pipe(
      z.url().refine(isAllowedAvatarUrl, {
        message: 'Avatar must be app media, an upload or a Google picture',
      })
    )
    .optional(),
  // Same window as the forms' min/max: 1900-01-01 up to today.
  birthday: z.iso
    .date()
    .refine(
      (day) =>
        day >= OLDEST_BIRTHDAY && day <= new Date().toISOString().slice(0, 10),
      { message: 'Birthday must be between 1900-01-01 and today' }
    )
    .optional(),
  gender: z.enum(['male', 'female', 'other']),
})

/**
 * Validates the body for `POST /api/user` profile creation.
 *
 * @returns A Zod schema for the create profile request
 * @throws {ZodError} When validation runs and required identity fields are missing or invalid
 * @remarks
 * The session user id (not a body field) determines ownership. All identity
 * fields except `avatar` and `birthday` are required at create time. Unknown
 * body, params, or query keys are rejected.
 * @see {@link profileIdentitySchema}
 * @see {@link userService.createUserProfile}
 */
export const createUserProfileSchema = z.strictObject({
  body: profileIdentitySchema,
  params: z.strictObject({}).optional().default({}),
  query: z.strictObject({}).optional().default({}),
})

/**
 * Validates the request for `PATCH /api/user/:userId` partial updates.
 *
 * @returns A Zod schema for params + body; body must contain at least one identity field
 * @throws {ZodError} When validation runs and `userId` is missing, the body is empty, or any field is invalid
 * @remarks
 * Body fields are all optional but the schema rejects an empty patch so callers
 * never persist a no-op write. Unknown body, params, or query keys are rejected.
 * @see {@link profileIdentitySchema}
 * @see {@link userService.updateUserProfile}
 */
export const updateUserProfileSchema = z.strictObject({
  params: z.strictObject({
    userId: pathIdField,
  }),
  body: profileIdentitySchema
    .partial()
    .refine((value) => Object.keys(value).length > 0, {
      message: 'At least one identity field is required',
    }),
  query: z.strictObject({}).optional().default({}),
})
