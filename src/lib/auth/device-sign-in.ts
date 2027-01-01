/**
 * Signs a device in with a code somebody approved on their phone.
 *
 * @module lib/auth/device-sign-in
 * @remarks
 * Better Auth's own `/device/token` answers an OAuth token; a browser needs
 * the session cookie. The plugin still decides everything about the code
 * (expiry, polling, single use). The path starts with `/sign-in` so the
 * `anonymous` plugin moves what the visitor did on the TV into the account.
 */
import type { BetterAuthPlugin } from 'better-auth'
import { createAuthEndpoint } from 'better-auth/api'
import { setSessionCookie } from 'better-auth/cookies'
import { redeemDeviceCode } from 'better-auth/plugins/device-authorization'
import { z } from 'zod'

/** The only client that may ask for codes. */
export const TV_CLIENT_ID = 'anidev-tv'

/** Life of a code: time to find the phone and sign in on it. */
export const DEVICE_CODE_TTL_SECONDS = 600

/** Seconds between the questions of a waiting TV. */
export const DEVICE_POLL_SECONDS = 5

export const deviceSignIn = () =>
  ({
    id: 'device-sign-in',
    endpoints: {
      signInDevice: createAuthEndpoint(
        '/sign-in/device',
        { method: 'POST', body: z.object({ deviceCode: z.string() }) },
        async (ctx) => {
          const { user } = await redeemDeviceCode({
            ctx,
            deviceCode: ctx.body.deviceCode,
            authorizeRedemption: () => ({
              ownershipWhere: { field: 'clientId', value: TV_CLIENT_ID },
              context: undefined,
            }),
            prepareRedemption: () => undefined,
          })
          const session = await ctx.context.internalAdapter.createSession(
            user.id
          )
          await setSessionCookie(ctx, { session, user })
          return ctx.json({ userId: user.id })
        }
      ),
    },
  }) satisfies BetterAuthPlugin
