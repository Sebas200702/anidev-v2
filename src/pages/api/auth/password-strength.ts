/**
 * `POST /api/auth/password-strength` — rates a password while it is typed.
 *
 * @module pages/api/auth/password-strength
 * @remarks
 * The password travels in the body and is neither stored nor logged. The
 * breach lookup only runs when the account is created.
 */
import type { APIContext, APIRoute } from 'astro'
import {
  passwordStrengthSchema,
  type PasswordStrengthInput,
} from '@auth/schemas'
import { getPasswordStrength } from '@auth/services/password-policy'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'

export const POST: APIRoute = withZodValidation(passwordStrengthSchema)(
  withErrorHandling(
    async ({
      validated,
    }: APIContext & { validated: { body: PasswordStrengthInput } }) => {
      const { password, name, email } = validated.body
      return {
        data: await getPasswordStrength(password, [name, email]),
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'no-store' }),
      }
    }
  )
)
