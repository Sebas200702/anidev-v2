/**
 * Content Security Policy definitions shared between middleware and layouts.
 *
 * @module config/security-headers
 * @remarks
 * Lives under `@config` so `@shared` layouts (such as `base-layout.astro`) can
 * emit `<meta http-equiv="Content-Security-Policy">` without importing from
 * `@middleware` (avoiding a `@shared -> @middleware` layer inversion).
 */
import { CSP_SCRIPT_HASHES } from '@config/csp-script-hashes'
import { env } from '@config/env'

/** Authorization origins the account-linking form is redirected to. */
const CSP_OAUTH_FORM_ORIGINS = [
  'https://accounts.google.com',
  'https://discord.com',
  'https://id.twitch.tv',
  'https://github.com',
] as const

/** Every directive except `img-src`, which is built with the storage origin. */
export const CSP_DIRECTIVES = [
  "default-src 'self'",
  "base-uri 'self'",
  "connect-src 'self' data: blob: https://a.animethemes.moe https://v.animethemes.moe https://i.ytimg.com https://www.youtube.com https://cloudflareinsights.com",
  "script-src 'self' 'unsafe-inline' https://www.gstatic.com https://static.cloudflareinsights.com",
  "frame-src 'self' https://www.youtube.com/ https://www.youtube-nocookie.com/",
  "style-src 'self' 'unsafe-inline'",
  "media-src 'self' blob: https://a.animethemes.moe https://v.animethemes.moe",
  "font-src 'self'",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  // Same-origin forms only, plus the OAuth providers `POST /api/auth/link/:id`
  // answers with a 302 to: Chrome applies `form-action` to the redirect chain.
  `form-action 'self' ${CSP_OAUTH_FORM_ORIGINS.join(' ')}`,
] as const

/** Static `img-src` sources. */
export const CSP_IMG_SOURCES = [
  "'self'",
  'data:',
  'blob:',
  'https://i.ytimg.com',
  'https://coffee-advanced-tern-335.mypinata.cloud',
  'https://pub-92474f7785774e91a790e086dfa6b2ef.r2.dev',
  'https://lh3.googleusercontent.com/',
  'https://cdn.discordapp.com/',
  'https://static-cdn.jtvnw.net/',
  'https://avatars.githubusercontent.com/',
  'https://anidev.app',
  'https://www.anidev.app',
  'https://www.youtube.com/',
] as const

/** Directive browsers ignore in `<meta http-equiv>` (header only). */
export const META_IGNORED_DIRECTIVE = 'frame-ancestors'

/** Policy for non-HTML responses (JSON, binaries, media): nothing may load. */
export const API_CONTENT_SECURITY_POLICY =
  "default-src 'none'; frame-ancestors 'none'"

/** Where browsers send violation reports (`report-uri` and `report-to csp`). */
export const CSP_REPORT_PATH = '/api/csp-report'

/** Named endpoint group the `report-to csp` directive points at. */
export const CSP_REPORT_GROUP = 'csp'

/** Value of the `Reporting-Endpoints` header sent with HTML responses. */
export const REPORTING_ENDPOINTS = `${CSP_REPORT_GROUP}="${CSP_REPORT_PATH}"`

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

/**
 * Builds the report-only policy from the enforced one: same directives, but
 * `script-src` drops `'unsafe-inline'` for the hashes of the inline scripts,
 * and violations are reported.
 *
 * @param storagePublicUrl - See {@link buildContentSecurityPolicy}
 * @param sentryDsns - See {@link buildContentSecurityPolicy}
 * @param scriptHashes - `'sha256-…'` sources of the inline scripts
 * @returns The `;`-joined policy
 */
export const buildReportOnlyContentSecurityPolicy = (
  storagePublicUrl?: string,
  sentryDsns: Array<string | undefined> = [],
  scriptHashes: readonly string[] = CSP_SCRIPT_HASHES
) => {
  const directives = buildContentSecurityPolicy(storagePublicUrl, sentryDsns)
    .split('; ')
    .map((directive) =>
      directive.startsWith('script-src ')
        ? [
            ...directive
              .split(' ')
              .filter((source) => source !== "'unsafe-inline'"),
            ...scriptHashes,
          ].join(' ')
        : directive
    )
  return [
    ...directives,
    `report-uri ${CSP_REPORT_PATH}`,
    `report-to ${CSP_REPORT_GROUP}`,
  ].join('; ')
}

/** Header policy for HTML responses. */
export const CONTENT_SECURITY_POLICY = buildContentSecurityPolicy(
  env.S3_PUBLIC_URL,
  [env.SENTRY_DSN, env.PUBLIC_SENTRY_DSN]
)

/** `Content-Security-Policy-Report-Only` for HTML responses. */
export const REPORT_ONLY_CONTENT_SECURITY_POLICY =
  buildReportOnlyContentSecurityPolicy(env.S3_PUBLIC_URL, [
    env.SENTRY_DSN,
    env.PUBLIC_SENTRY_DSN,
  ])

/** Same policy for `<meta http-equiv>`, which ignores `frame-ancestors`. */
export const META_CONTENT_SECURITY_POLICY = CONTENT_SECURITY_POLICY.split('; ')
  .filter((directive) => !directive.startsWith(META_IGNORED_DIRECTIVE))
  .join('; ')
