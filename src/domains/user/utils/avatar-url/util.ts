/**
 * Allowlist for client-written avatar URLs.
 *
 * @module domains/user/utils/avatar-url/util
 * @remarks
 * A profile avatar is shown to every visitor, so an arbitrary URL would let
 * a user embed a tracking pixel. Only the app's own `/media` catalog art,
 * the storage bucket and the pictures of the sign-in providers are accepted. URLs are
 * normalized first, so `..` segments cannot escape `/media/`.
 */
import { env } from '@config/env'
import { PROVIDER_AVATAR_URL_PREFIXES } from '@user/constants'
import { stripTrailingSlashes } from '@utils/string/trailing-slash-util'

const withTrailingSlash = (url: string) => `${stripTrailingSlashes(url)}/`

const allowedPrefixes = () =>
  [
    `${withTrailingSlash(env.APP_BASE_URL)}media/`,
    env.S3_PUBLIC_URL && withTrailingSlash(env.S3_PUBLIC_URL),
    ...PROVIDER_AVATAR_URL_PREFIXES,
  ].filter((prefix): prefix is string => Boolean(prefix))

/**
 * Whether `value` may be stored as a profile avatar.
 *
 * @param value - Absolute URL sent by the client
 * @returns `true` when it points at an allowed origin and path
 */
export const isAllowedAvatarUrl = (value: string): boolean => {
  let href: string
  try {
    href = new URL(value).href
  } catch {
    return false
  }
  return allowedPrefixes().some((prefix) => href.startsWith(prefix))
}

/**
 * Resolves an origin-relative avatar path against the app origin.
 *
 * @param value - Absolute URL or path starting with a single `/`
 * @returns An absolute URL for relative paths; any other value unchanged
 * @remarks
 * Reads return `/media/...` paths as stored; resolving them lets a client
 * resend its current avatar unchanged without a 400.
 */
export const resolveAvatarUrl = (value: string): string => {
  if (!/^\/(?!\/)/.test(value)) return value
  try {
    return new URL(value, env.APP_BASE_URL).href
  } catch {
    return value
  }
}
