/**
 * Content Security Policy emitted as a real HTTP header for documents.
 *
 * @module middleware/security-headers/policy
 * @remarks
 * `base-layout.astro` mirrors it as `<meta http-equiv>` through
 * {@link META_CONTENT_SECURITY_POLICY}, so both policies always match.
 *
 * Residual `'unsafe-inline'` (documented, not removable): Astro 7 injects
 * inline scripts that cannot be hashed statically (`<ClientRouter />` view
 * transitions, island hydration payloads) and inline styles (Tailwind,
 * `astro-font`), so `script-src`/`style-src` keep `'unsafe-inline'`.
 * Revisit only if Astro ships nonce/hash support for its injections.
 *
 * The env-driven parts are the uploads origin (`S3_PUBLIC_URL`) in `img-src`
 * (profile avatars and banners are served straight from storage) and the
 * Sentry/Rustrak ingest origin in `connect-src`, derived from the DSN.
 */
import { env } from '@config/env'
import {
  CSP_DIRECTIVES,
  CSP_IMG_SOURCES,
  META_IGNORED_DIRECTIVE,
} from '@middleware/security-headers/constants'

/**
 * Extracts the ingest origin from a Sentry DSN.
 *
 * @param dsn - `SENTRY_DSN` / `PUBLIC_SENTRY_DSN`
 * @returns The DSN origin, or `undefined` when unset or unparseable
 */
export const getSentryOrigin = (dsn?: string) => {
  if (!dsn) return undefined
  try {
    return new URL(dsn).origin
  } catch {
    return undefined
  }
}

/**
 * Builds the policy, allowing the storage origin for images and the Sentry
 * origins for `connect-src` when given.
 *
 * @param storagePublicUrl - `S3_PUBLIC_URL`; only its origin is allowed
 * @param sentryDsns - DSNs whose origins may receive browser events
 * @returns The `;`-joined policy
 */
export const buildContentSecurityPolicy = (
  storagePublicUrl?: string,
  sentryDsns: Array<string | undefined> = []
) => {
  const imgSources = storagePublicUrl
    ? [...CSP_IMG_SOURCES, new URL(storagePublicUrl).origin]
    : CSP_IMG_SOURCES
  const sentryOrigins = [
    ...new Set(sentryDsns.map(getSentryOrigin).filter(Boolean)),
  ]
  const directives = CSP_DIRECTIVES.map((directive) =>
    directive.startsWith('connect-src') && sentryOrigins.length > 0
      ? `${directive} ${sentryOrigins.join(' ')}`
      : directive
  )
  return [...directives, `img-src ${imgSources.join(' ')}`].join('; ')
}

/** Header policy for HTML responses. */
export const CONTENT_SECURITY_POLICY = buildContentSecurityPolicy(
  env.S3_PUBLIC_URL,
  [env.SENTRY_DSN, import.meta.env?.PUBLIC_SENTRY_DSN as string | undefined]
)

/** Same policy for `<meta http-equiv>`, which ignores `frame-ancestors`. */
export const META_CONTENT_SECURITY_POLICY = CONTENT_SECURITY_POLICY.split('; ')
  .filter((directive) => !directive.startsWith(META_IGNORED_DIRECTIVE))
  .join('; ')
