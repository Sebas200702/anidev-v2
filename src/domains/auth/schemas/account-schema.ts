/**
 * Zod schemas for the account routes: email code, password strength, password
 * change and session id.
 *
 * @module domains/auth/schemas/account-schema
 */
import { z } from 'zod'
import { PASSWORD_MAX_LENGTH } from '@auth/constants'

/** Code sent to the email of the account. */
export const verifyEmailSchema = z.object({
  body: z.object({ code: z.string().regex(/^\d{6}$/) }),
})

/** Password being typed, with what is known of the account so far. */
export const passwordStrengthSchema = z.object({
  body: z.object({
    password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
    name: z.string().max(200).default(''),
    email: z.string().max(320).default(''),
  }),
})

/** Validated body of the password strength route. */
export type PasswordStrengthInput = z.infer<
  typeof passwordStrengthSchema
>['body']

/** A new password; the current one is only missing when there is none. */
export const changePasswordSchema = z.object({
  body: z.strictObject({
    currentPassword: z.string().min(1).max(PASSWORD_MAX_LENGTH).optional(),
    newPassword: z.string().min(1).max(PASSWORD_MAX_LENGTH),
  }),
})

/** One session of the account. */
export const sessionIdSchema = z.object({
  params: z.object({ sessionId: z.string().min(1).max(100) }),
})
