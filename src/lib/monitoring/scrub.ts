/**
 * PII scrubbing for outgoing Sentry events and pino-bridged logs.
 *
 * @module lib/monitoring/scrub
 */

const SENSITIVE_KEYS = new Set([
  'email',
  'password',
  'token',
  'cookie',
  'authorization',
  'set-cookie',
])

const REDACTED = '[redacted]'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isSensitiveKey = (key: string) => SENSITIVE_KEYS.has(key.toLowerCase())

/** Redacts sensitive keys of a flat record, keeping the rest. */
const redactSensitiveKeys = (record: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(record).map(([key, value]) => [
      key,
      isSensitiveKey(key) ? REDACTED : value,
    ])
  )

/** Drops the query string and fragment of a URL-like string. */
export const stripQueryString = (url: string) => url.split(/[?#]/, 1)[0]

const scrubRequest = (request: Record<string, unknown>) => {
  if (isRecord(request.headers))
    request.headers = redactSensitiveKeys(request.headers)
  if (typeof request.cookies === 'string') request.cookies = REDACTED
  else if (isRecord(request.cookies))
    request.cookies = Object.fromEntries(
      Object.keys(request.cookies).map((name) => [name, REDACTED])
    )
  if (request.data !== undefined) request.data = REDACTED
  if (request.query_string !== undefined) request.query_string = REDACTED
  if (typeof request.url === 'string')
    request.url = stripQueryString(request.url)
}

const scrubBreadcrumbs = (breadcrumbs: unknown[]) =>
  breadcrumbs.map((crumb) => {
    if (!isRecord(crumb)) return crumb
    const { data, ...rest } = crumb
    const scrubbed: Record<string, unknown> = { ...rest }
    if (typeof rest.message === 'string')
      scrubbed.message = stripQueryString(rest.message)
    if (data !== undefined) scrubbed.data = REDACTED
    return scrubbed
  })

/**
 * Scrubs PII from a Sentry event before it leaves the process.
 *
 * @param event - Outgoing Sentry event
 * @returns The event with request cookies/body/query, user email and IP,
 * breadcrumbs, and `extra` redacted
 */
export const scrubEvent = <T>(event: T): T => {
  const record = event as Record<string, unknown>
  if (isRecord(record.request)) scrubRequest(record.request)
  if (isRecord(record.user)) {
    const { email: _email, ip_address: _ip, ...rest } = record.user
    record.user = rest
  }
  if (Array.isArray(record.breadcrumbs))
    record.breadcrumbs = scrubBreadcrumbs(record.breadcrumbs)
  if (isRecord(record.extra)) record.extra = redactAllValues(record.extra)
  return event
}

const redactAllValues = (record: Record<string, unknown>) =>
  Object.fromEntries(Object.keys(record).map((key) => [key, REDACTED]))

/**
 * Scrubs structured logs forwarded by the pino bridge.
 *
 * @param log - Outgoing Sentry log with free-form `attributes`
 * @returns The log with sensitive attribute values redacted
 */
export const scrubLog = <T>(log: T): T => {
  const record = log as Record<string, unknown>
  if (isRecord(record.attributes))
    record.attributes = redactSensitiveKeys(record.attributes)
  return log
}
