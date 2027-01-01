/**
 * Signs a TV in from a phone: a code on one side, an approval on the other.
 *
 * @module domains/auth/services/device-link/service
 * @remarks
 * Better Auth keeps the codes (RFC 8628). Opening the approval page ties the
 * code to that account, so nobody else can approve it, and the page names the
 * device: approving a code somebody else sent would give them the account.
 */
import { deviceCodeRepository } from '@auth/repositories/device-code'
import { describeDevice } from '@auth/utils/device-name'
import { mapBetterAuthError } from '@auth/utils/map-better-auth-error'
import { config } from '@config/index'
import { TV_CLIENT_ID } from '@lib/auth/device-sign-in'
import { auth } from '@lib/auth/server'
import { logger } from '@utils/logger-util'
import { buildQr, formatUserCode, normalizeUserCode } from './code'
import type { DeviceLink, DeviceLinkStatus, DeviceReview } from './types'

const WAITING = new Set(['authorization_pending', 'slow_down'])

/** OAuth error name of a Better Auth failure. */
const errorName = (error: unknown): string =>
  (error as { body?: { error?: string } } | null)?.body?.error ?? ''

/** Page where the phone approves a code. */
const buildLinkUrl = (code: string): string => {
  const url = new URL('/link', config.baseUrl)
  url.searchParams.set('code', code)
  return url.href
}

export const deviceLinkService = {
  /**
   * A new code for the TV that asks.
   *
   * @param userAgent - Names the device on the approval page
   */
  async start(userAgent: string | null): Promise<DeviceLink> {
    await deviceCodeRepository.deleteExpired().catch((error: unknown) => {
      logger.warn({ err: error }, 'device link: expired codes were kept')
    })
    const created = await auth.api.deviceCode({
      body: { client_id: TV_CLIENT_ID, scope: describeDevice(userAgent).name },
    })
    const userCode = formatUserCode(created.user_code)
    return {
      deviceCode: created.device_code,
      userCode,
      qr: buildQr(buildLinkUrl(userCode)),
      expiresInSeconds: created.expires_in,
      intervalSeconds: created.interval,
    }
  },

  /**
   * Signs the TV in when its code was approved.
   *
   * @returns Where the code stands; `headers` carry the session once approved
   */
  async redeem(
    deviceCode: string,
    requestHeaders: Headers
  ): Promise<{ status: DeviceLinkStatus; headers?: Headers }> {
    try {
      const { headers } = await auth.api.signInDevice({
        body: { deviceCode },
        headers: requestHeaders,
        returnHeaders: true,
      })
      return { status: 'approved', headers }
    } catch (error) {
      const name = errorName(error)
      if (WAITING.has(name)) return { status: 'pending' }
      if (name === 'access_denied') return { status: 'denied' }
      // Unknown or used codes end the same way: the TV asks for another.
      if (name === 'expired_token' || name === 'invalid_grant')
        return { status: 'expired' }
      throw mapBetterAuthError(error)
    }
  },

  /** Ties a code to the account of the request, which may then answer it. */
  async review(typed: string, requestHeaders: Headers): Promise<DeviceReview> {
    const code = normalizeUserCode(typed)
    if (!code) return undefined
    try {
      const found = await auth.api.deviceVerify({
        query: { user_code: code },
        headers: requestHeaders,
      })
      // Without a client the code belongs to another account.
      if (found.status !== 'pending' || !('client_id' in found))
        return undefined
      return {
        userCode: formatUserCode(code),
        device: found.scope || describeDevice(null).name,
      }
    } catch (error) {
      if (errorName(error)) return undefined
      throw mapBetterAuthError(error)
    }
  },

  /**
   * Answers a code the account has reviewed.
   *
   * @returns `false` when the code can no longer be answered
   */
  async decide(
    typed: string,
    isApproved: boolean,
    requestHeaders: Headers
  ): Promise<boolean> {
    const body = { userCode: normalizeUserCode(typed) }
    try {
      await (isApproved
        ? auth.api.deviceApprove({ body, headers: requestHeaders })
        : auth.api.deviceDeny({ body, headers: requestHeaders }))
      return true
    } catch (error) {
      if (errorName(error)) return false
      throw mapBetterAuthError(error)
    }
  },
}
