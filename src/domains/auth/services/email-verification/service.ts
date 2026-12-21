/**
 * Proves that a user owns the email of their account, with a code sent to it.
 *
 * @module domains/auth/services/email-verification/service
 */
import { auth, EMAIL_CODE_TTL_SECONDS, type User } from '@lib/auth/server'
import { isEmailEnabled, sendEmail } from '@lib/email'
import {
  DomainError,
  InfraError,
  ValidationError,
} from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { buildCodeEmail } from './message'
import { forgetSentCode, readSentCode, reserveSend } from './throttle'

const SECONDS_PER_MINUTE = 60

type Account = Pick<User, 'id' | 'email' | 'emailVerified'>

/** Better Auth codes after which the same code will never work. */
const SPENT_CODES = new Set(['OTP_EXPIRED', 'TOO_MANY_ATTEMPTS'])

const getBetterAuthCode = (error: unknown): string | undefined =>
  (error as { body?: { code?: string } }).body?.code

export const emailVerificationService = {
  /** Whether to ask this user: not verified yet, and email can be sent. */
  isNeeded: (user: Pick<User, 'emailVerified'>): boolean =>
    isEmailEnabled() && !user.emailVerified,

  /** Whether a working code was already sent, and the wait for another. */
  getStatus: (userId: string) => readSentCode(userId),

  /**
   * Sends a new code; the previous one stops working.
   *
   * @returns Seconds until another can be asked for
   * @throws {DomainError} `EMAIL_NOT_CONFIGURED`
   * @throws {RateLimitedError} Asked too soon or too often
   * @throws {InfraError} The email could not be sent
   */
  async send({ id, email, emailVerified }: Account): Promise<number> {
    if (emailVerified) return 0
    if (!isEmailEnabled()) {
      throw new DomainError(
        ErrorCodes.EMAIL_NOT_CONFIGURED,
        'Email delivery is not configured'
      )
    }
    const retryAfter = await reserveSend(id)
    try {
      const code = await auth.api.createVerificationOTP({
        body: { email, type: 'email-verification' },
      })
      const minutes = EMAIL_CODE_TTL_SECONDS / SECONDS_PER_MINUTE
      await sendEmail(buildCodeEmail(email, code, minutes))
    } catch (error) {
      await forgetSentCode(id)
      throw new InfraError(
        ErrorCodes.EXTERNAL_API_ERROR,
        'The verification email could not be sent',
        undefined,
        error
      )
    }
    return retryAfter
  },

  /**
   * Marks the email as verified when the code is right.
   *
   * @throws {ValidationError} `VERIFICATION_CODE_INVALID`, or
   * `VERIFICATION_CODE_EXPIRED` when a new code is needed
   */
  async verify(
    { id, email, emailVerified }: Account,
    code: string
  ): Promise<void> {
    if (emailVerified) return
    try {
      await auth.api.verifyEmailOTP({ body: { email, otp: code } })
    } catch (error) {
      const reason = getBetterAuthCode(error)
      if (reason && SPENT_CODES.has(reason)) {
        await forgetSentCode(id)
        throw new ValidationError(
          ErrorCodes.VERIFICATION_CODE_EXPIRED,
          'The code no longer works'
        )
      }
      if (reason !== 'INVALID_OTP') throw error
      throw new ValidationError(
        ErrorCodes.VERIFICATION_CODE_INVALID,
        'The code is not right'
      )
    }
    await forgetSentCode(id)
  },
}
