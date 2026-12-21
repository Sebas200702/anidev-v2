/**
 * Content Security Policy violation report collector.
 *
 * @module pages/api/csp-report
 *
 * **Route:** `POST /api/csp-report` — target of `report-uri` (legacy
 * `application/csp-report`) and `report-to csp` (`application/reports+json`).
 *
 * **Authentication:** public; browsers send reports without credentials. The
 * body is capped at 16 KiB and the `rl:csp-report:<ip>` bucket bounds it.
 * Nothing is stored: each violation becomes one compact log line.
 *
 * | Status | When |
 * |--------|------|
 * | 204 | Report logged |
 * | 400 | Body is not JSON or holds no CSP violation |
 * | 413 | Body over 16 KiB |
 * | 429 | Rate limited (middleware) |
 */
import { ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { requestTooLarge } from '@shared/errors/request-errors'
import { createErrorResponse } from '@shared/http/create-api-response-util'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { readBoundedBytes } from '@shared/http/read-bounded-bytes'
import { logger } from '@utils/logger-util'
import { z } from 'zod'
import type { APIRoute } from 'astro'

const MAX_REPORT_BYTES = 16 * 1024
const MAX_FIELD_LENGTH = 200
const MAX_VIOLATIONS_LOGGED = 10

const text = z.string().optional()

/** `application/csp-report`: `{ "csp-report": { … } }`. */
const legacyReportSchema = z.object({
  'csp-report': z.object({
    'document-uri': text,
    'violated-directive': text,
    'effective-directive': text,
    'blocked-uri': text,
    'script-sample': text,
  }),
})

/** `application/reports+json`: an array of `{ type, body }` reports. */
const reportingApiItemSchema = z.object({
  type: z.string(),
  url: text,
  body: z
    .object({
      documentURL: text,
      effectiveDirective: text,
      blockedURL: text,
      sample: text,
    })
    .optional(),
})

interface Violation {
  directive: string
  blockedUri: string
  documentPath: string
  sample: string
}

const clip = (value = '') => value.slice(0, MAX_FIELD_LENGTH)

/** Path only: query strings and fragments may carry tokens. */
const pathOf = (uri = '') => {
  try {
    return clip(new URL(uri).pathname)
  } catch {
    return ''
  }
}

const malformed = (message: string) =>
  new ValidationError(ErrorCodes.VALIDATION_ERROR, 'Invalid request', {
    issues: [{ code: 'custom', path: ['body'], message }],
  })

const fromLegacy = (body: unknown): Violation[] => {
  const parsed = legacyReportSchema.safeParse(body)
  if (!parsed.success) return []
  const report = parsed.data['csp-report']
  const directive =
    report['effective-directive'] ?? report['violated-directive']
  if (!directive) return []
  return [
    {
      directive: clip(directive),
      blockedUri: clip(report['blocked-uri']),
      documentPath: pathOf(report['document-uri']),
      sample: clip(report['script-sample']),
    },
  ]
}

const fromReportingApi = (body: unknown): Violation[] => {
  if (!Array.isArray(body)) return []
  const violations: Violation[] = []
  for (const item of body) {
    const parsed = reportingApiItemSchema.safeParse(item)
    if (!parsed.success || parsed.data.type !== 'csp-violation') continue
    const report = parsed.data.body
    if (!report?.effectiveDirective) continue
    violations.push({
      directive: clip(report.effectiveDirective),
      blockedUri: clip(report.blockedURL),
      documentPath: pathOf(report.documentURL ?? parsed.data.url),
      sample: clip(report.sample),
    })
  }
  return violations
}

const readViolations = async (request: Request): Promise<Violation[]> => {
  const declared = Number(request.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > MAX_REPORT_BYTES) {
    throw requestTooLarge(MAX_REPORT_BYTES)
  }
  const bytes = await readBoundedBytes(request, MAX_REPORT_BYTES)
  let body: unknown
  try {
    body = JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    throw malformed('Request body is not valid JSON')
  }
  const violations = [...fromLegacy(body), ...fromReportingApi(body)]
  if (violations.length === 0) throw malformed('No CSP violation in the report')
  return violations
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const violations = await readViolations(request)
    for (const csp of violations.slice(0, MAX_VIOLATIONS_LOGGED)) {
      logger.info({ csp }, 'CSP violation report')
    }
    return new Response(null, { status: 204 })
  } catch (error) {
    const { payload, headers } = createErrorResponse(error)
    return jsonResponse(payload, headers, payload.status)
  }
}
