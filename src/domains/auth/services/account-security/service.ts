/**
 * Password, linked accounts and open sessions of the signed-in user.
 *
 * @module domains/auth/services/account-security/service
 */
import { getEnabledProviders } from '@auth/config'
import { assertPasswordPolicy } from '@auth/services/password-policy'
import { describeDevice } from '@auth/utils/device-name'
import { auth, type Session } from '@lib/auth/server'
import { DomainError, ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import type { AccountSecurity } from './types'

const CREDENTIAL_PROVIDER_ID = 'credential'
/** Same age Better Auth asks for to unlink an account. */
const FRESH_MS = 24 * 60 * 60 * 1000

const getCode = (error: unknown): string | undefined =>
  (error as { body?: { code?: string } }).body?.code

const notFresh = () =>
  new DomainError(ErrorCodes.SESSION_NOT_FRESH, 'Sign in again to do this')

export const accountSecurityService = {
  /** Reads how the user signs in and where. */
  async getOverview(
    headers: Headers,
    currentSessionId: string | undefined
  ): Promise<AccountSecurity> {
    const [accounts, sessions] = await Promise.all([
      auth.api.listUserAccounts({ headers }),
      auth.api.listSessions({ headers }),
    ])
    const linked = new Set(accounts.map(({ providerId }) => providerId))
    return {
      hasPassword: linked.has(CREDENTIAL_PROVIDER_ID),
      canUnlink: linked.size > 1,
      providers: getEnabledProviders().map(({ id, label }) => ({
        id,
        label,
        isLinked: linked.has(id),
      })),
      sessions: sessions
        .map(({ id, userAgent, updatedAt }) => ({
          ...describeDevice(userAgent),
          id,
          isCurrent: id === currentSessionId,
          usedAt: new Date(updatedAt).toISOString(),
        }))
        .toSorted(
          (a, b) =>
            Number(b.isCurrent) - Number(a.isCurrent) ||
            b.usedAt.localeCompare(a.usedAt)
        ),
    }
  },

  /**
   * Changes the password and closes the other sessions, or sets the first one
   * of an account that signs in with a provider.
   *
   * @returns Headers with the cookie of the new session, if it changed
   * @throws {ValidationError} `PASSWORD_TOO_WEAK`, `PASSWORD_BREACHED` or
   * `PASSWORD_INCORRECT`
   * @throws {DomainError} `SESSION_NOT_FRESH` when setting the first one
   */
  async changePassword(
    headers: Headers,
    { user, session }: Session,
    input: { currentPassword?: string; newPassword: string }
  ): Promise<Headers> {
    const { currentPassword, newPassword } = input
    if (currentPassword !== undefined && currentPassword === newPassword) {
      throw new ValidationError(
        ErrorCodes.VALIDATION_ERROR,
        'The new password must be different from the current one'
      )
    }
    await assertPasswordPolicy(newPassword, [user.name, user.email])
    if (currentPassword === undefined) {
      const accounts = await auth.api.listUserAccounts({ headers })
      if (accounts.some((a) => a.providerId === CREDENTIAL_PROVIDER_ID)) {
        // Replacing an existing password always needs the current one.
        throw new ValidationError(
          ErrorCodes.PASSWORD_INCORRECT,
          'The current password is required'
        )
      }
      // A stolen old session must not be able to add a way in.
      if (Date.now() - new Date(session.createdAt).getTime() > FRESH_MS) {
        throw notFresh()
      }
      await auth.api.setPassword({ body: { newPassword }, headers })
      return new Headers()
    }
    try {
      const result = await auth.api.changePassword({
        body: { currentPassword, newPassword, revokeOtherSessions: true },
        headers,
        returnHeaders: true,
      })
      return result.headers
    } catch (error) {
      if (getCode(error) !== 'INVALID_PASSWORD') throw error
      throw new ValidationError(
        ErrorCodes.PASSWORD_INCORRECT,
        'The current password is not right'
      )
    }
  },

  /** Closes one session; an unknown id is already closed. */
  async closeSession(headers: Headers, sessionId: string): Promise<void> {
    const sessions = await auth.api.listSessions({ headers })
    const found = sessions.find(({ id }) => id === sessionId)
    if (!found) return
    await auth.api.revokeSession({ body: { token: found.token }, headers })
  },

  /** Closes every session but the one asking. */
  async closeOtherSessions(headers: Headers): Promise<void> {
    await auth.api.revokeOtherSessions({ headers })
  },

  /**
   * Removes a provider from the account.
   *
   * @throws {DomainError} `LAST_SIGN_IN_METHOD` or `SESSION_NOT_FRESH`
   */
  async unlink(headers: Headers, providerId: string): Promise<void> {
    try {
      const accounts = await auth.api.listUserAccounts({ headers })
      const linked = accounts.find((item) => item.providerId === providerId)
      if (!linked) return
      await auth.api.unlinkAccount({
        body: { accountId: linked.id },
        headers,
      })
    } catch (error) {
      const code = getCode(error)
      if (code === 'FAILED_TO_UNLINK_LAST_ACCOUNT') {
        throw new DomainError(
          ErrorCodes.LAST_SIGN_IN_METHOD,
          'Another way to sign in is needed first'
        )
      }
      throw code === 'SESSION_NOT_FRESH' ? notFresh() : error
    }
  },
}
