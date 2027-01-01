/**
 * @module types/env.d
 *
 * Ambient TypeScript declarations that augment Astro's global `App` namespace
 * and document the shape of authenticated request locals. Ensures middleware,
 * pages, and API routes share consistent typing for `user` and `session`
 * without manual casting.
 *
 * @remarks
 * This file is a declaration-only module (`.d.ts`); it emits no JavaScript.
 * Types are sourced from the Better Auth server instance so client and server
 * stay aligned when auth plugins change session payload fields.
 *
 * @see {@link module:lib/auth/server} for inferred `User` and `Session` types
 * @see {@link module:middleware/auth-middleware} for runtime population of locals
 */
/// <reference path="../../.astro/types.d.ts" />

declare namespace App {
  /**
   * Per-request context attached by Astro middleware and available in
   * pages, endpoints, and `Astro.locals`.
   */
  interface Locals {
    /** Items per part of a list, from the person's cookie. */
    listSize?: import('@utils/list-size').ListSize
    /** Interface language picked by the URL prefix. */
    locale: import('@shared/i18n/locales').Locale
    /** Style sheet with the signed-in user's theme; unset for the stock look. */
    themeCss?: string
    /** Colour scheme that user chose; unset for the stock dark one. */
    themeMode?: import('@utils/theme').ThemeMode
    /** Profile picture of the signed-in user. */
    avatar?: string
    /** Settings of the signed-in user; `null` when they could not be read. */
    accountSettings?: {
      userId: string
      hasLook: boolean
      settings: import('@settings/schemas').AccountSettings | null
    } | null

    /**
     * Authenticated user record, or `null` when the request is anonymous or
     * session resolution failed on a protected route.
     *
     * @see {@link module:lib/auth/server.User}
     */
    user: import('@lib/auth/server').User | null

    /**
     * Active session metadata (token expiry, id), or `null` when no valid
     * session is bound to the request.
     *
     * @see {@link module:lib/auth/server.Session}
     */
    session: import('@lib/auth/server').Session['session'] | null

    /**
     * Request correlation id for access/error log lines. Always set by the
     * middleware (client-supplied `x-request-id` or generated); route
     * wrappers read it to correlate their error lines with the access line.
     */
    requestId: string
  }
}

interface Window {
  /** Applies the stored settings to the page; set by `SettingsBoot`. */
  applySettings?: () => void
  /** Takes the settings of an account the page did not carry; set by `SettingsBoot`. */
  adoptAccountSettings?: (account: unknown) => void
}

/** Root `package.json` version, injected by Vite `define` at build/test time. */
declare const __APP_VERSION__: string
