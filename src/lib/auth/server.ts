/**
 * @module lib/auth/server
 *
 * Server-side Better Auth configuration wired to the shared Drizzle database
 * client and auth schema tables. Exports the configured `auth` instance plus
 * inferred TypeScript types consumed by middleware, `App.Locals`, and the
 * typed browser client.
 *
 * @remarks
 * Server-only module: includes `BETTER_AUTH_SECRET` usage and must not be
 * imported from client islands. Email/password authentication is enabled;
 * the sign-in providers are in `./social-providers`.
 *
 * @see {@link module:config/env} for `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL`
 * @see {@link module:lib/db/schemas/auth-schema} for Drizzle table definitions
 */
import { betterAuth } from 'better-auth'
import { anonymous } from 'better-auth/plugins/anonymous'
import { deviceAuthorization } from 'better-auth/plugins/device-authorization'
import { emailOTP } from 'better-auth/plugins/email-otp'
import { env } from '@config/env'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from '@db/client'
import { account, session, user, verification } from '@db/schemas/auth-schema'
import { deviceCode } from '@db/schemas/device-code'
import {
  DEVICE_CODE_TTL_SECONDS,
  DEVICE_POLL_SECONDS,
  deviceSignIn,
  TV_CLIENT_ID,
} from '@lib/auth/device-sign-in'
import { linkAnonymousAccount } from '@lib/auth/link-anonymous'
import { bootstrapSocialProfile } from '@lib/auth/social-profile'
import { getSocialCredentials } from '@lib/auth/social-providers'

/** Life of an email verification code. */
export const EMAIL_CODE_TTL_SECONDS = 600

/**
 * Configured Better Auth server instance backed by Drizzle and PostgreSQL.
 *
 * @remarks
 * Singleton for the process lifetime. Session cookies and token validation
 * are handled internally by Better Auth route handlers mounted under `/api/auth`.
 *
 * @see {@link Auth} for typeof alias used by the client generic
 */
export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.APP_BASE_URL,
  // Pin the internal logger to `warn`: Better Auth logs an info line containing
  // the raw email on duplicate sign-up (`Sign-up attempt for existing email`),
  // and this option object is the only control it exposes (verified against
  // @better-auth/core `createLogger`: `{ disabled, level, disableColors, log }`,
  // default level `warn`). Errors still surface; our mapped auth errors keep
  // the cause in our own redacted logs.
  logger: { level: 'warn' },
  emailAndPassword: {
    enabled: true,
    // `assertPasswordPolicy` runs first and also rates the password.
    minPasswordLength: 12,
  },
  socialProviders: getSocialCredentials(),
  account: {
    accountLinking: {
      enabled: true,
      // Verifying the email is optional, so a same-email provider sign-in must
      // not open an existing account: whoever registered that email first
      // could otherwise receive the victim's login. Linking happens only from
      // inside a session.
      disableImplicitLinking: true,
      trustedProviders: [],
    },
  },
  plugins: [
    // Visitors get a session on their first server-bound write; signing up or
    // in moves their rows into the account. The plugin deletes the emptied
    // anonymous user after the link (default kept: no expiry job exists).
    anonymous({ onLinkAccount: (data) => linkAnonymousAccount(data) }),
    emailOTP({
      // Codes come from `createVerificationOTP`; `emailVerificationService`
      // sends them, so a failed delivery reaches the user.
      sendVerificationOTP: async () => {},
      otpLength: 6,
      expiresIn: EMAIL_CODE_TTL_SECONDS,
      allowedAttempts: 5,
      storeOTP: 'hashed',
      disableSignUp: true,
    }),
    // A TV shows a code and the phone approves it.
    deviceAuthorization({
      expiresIn: `${DEVICE_CODE_TTL_SECONDS}s`,
      interval: `${DEVICE_POLL_SECONDS}s`,
      validateClient: (id) => id === TV_CLIENT_ID,
    }),
    deviceSignIn(),
  ],
  databaseHooks: {
    account: {
      create: {
        after: async (account) => {
          await bootstrapSocialProfile(account)
        },
      },
    },
  },
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user,
      session,
      account,
      verification,
      deviceCode,
    },
  }),
})

/**
 * Better Auth instance type for generic binding in domain services.
 *
 * @remarks
 * Use this type rather than duplicating client method signatures when wrapping
 * auth in domain services.
 */
export type Auth = typeof auth

/**
 * Full session payload inferred from the configured auth instance, including
 * nested `session` and `user` objects returned by `getSession`.
 *
 * @see {@link User} for the user subset attached to `App.Locals`
 */
export type Session = typeof auth.$Infer.Session

/**
 * Authenticated user shape attached to `App.Locals.user` after middleware
 * resolution.
 *
 * @remarks
 * Excludes session metadata; use {@link Session} when expiry and token fields
 * are required.
 *
 * @see {@link module:types/env.d} for locals augmentation
 */
export type User = typeof auth.$Infer.Session.user
