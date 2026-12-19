/**
 * The report-only policy derives from the enforced one.
 *
 * @module config/__tests__/security-headers-report-only
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: {} }))

import { CSP_SCRIPT_HASHES } from '@config/csp-script-hashes'
import {
  buildContentSecurityPolicy,
  buildReportOnlyContentSecurityPolicy,
  CSP_REPORT_PATH,
  REPORTING_ENDPOINTS,
} from '@config/security-headers'

const directives = (policy: string) => policy.split('; ')
const find = (policy: string, name: string) =>
  directives(policy).find((directive) => directive.startsWith(`${name} `))

describe('buildReportOnlyContentSecurityPolicy', () => {
  const policy = buildReportOnlyContentSecurityPolicy()

  it('swaps script-src for self, the same hosts and the hashes', () => {
    expect(find(policy, 'script-src')).toBe(
      [
        "script-src 'self'",
        'https://www.gstatic.com',
        'https://static.cloudflareinsights.com',
        ...CSP_SCRIPT_HASHES,
      ].join(' ')
    )
  })

  it("has no 'unsafe-inline' or 'strict-dynamic' in script-src", () => {
    const scriptSrc = find(policy, 'script-src') ?? ''
    expect(scriptSrc).not.toContain("'unsafe-inline'")
    expect(scriptSrc).not.toContain("'strict-dynamic'")
  })

  it("keeps style-src 'unsafe-inline'", () => {
    expect(find(policy, 'style-src')).toBe("style-src 'self' 'unsafe-inline'")
  })

  it('adds report-uri and report-to', () => {
    expect(directives(policy)).toContain(`report-uri ${CSP_REPORT_PATH}`)
    expect(directives(policy)).toContain('report-to csp')
    expect(REPORTING_ENDPOINTS).toBe(`csp="${CSP_REPORT_PATH}"`)
  })

  it('differs from the enforced policy only in script-src and the report directives', () => {
    const rest = (value: string) =>
      directives(value).filter(
        (directive) =>
          !directive.startsWith('script-src') &&
          !directive.startsWith('report-')
      )
    expect(rest(policy)).toEqual(rest(buildContentSecurityPolicy()))
  })

  it('follows the Sentry and storage merging of the enforced policy', () => {
    const args: [string, string[]] = [
      'http://localhost:9000/media',
      ['https://abc@o1.ingest.sentry.io/1'],
    ]
    const reportOnly = buildReportOnlyContentSecurityPolicy(...args)
    expect(find(reportOnly, 'connect-src')).toBe(
      find(buildContentSecurityPolicy(...args), 'connect-src')
    )
    expect(find(reportOnly, 'img-src')).toContain('http://localhost:9000')
  })
})
