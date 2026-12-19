/**
 * Report-only CSP and `Reporting-Endpoints` on HTML responses only.
 *
 * @module middleware/__tests__/security-headers-report-only
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: {} }))

import { CSP_SCRIPT_HASHES } from '@config/csp-script-hashes'
import { applySecurityHeaders } from '@middleware/security-headers'
import {
  CONTENT_SECURITY_POLICY,
  REPORT_ONLY_CONTENT_SECURITY_POLICY,
} from '@config/security-headers'

const html = () =>
  new Response('<html></html>', {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
const json = () =>
  new Response('{}', { headers: { 'Content-Type': 'application/json' } })

describe('report-only policy header', () => {
  it('is present on HTML next to the unchanged enforced header', () => {
    const { headers } = applySecurityHeaders(html(), 'r1')
    expect(headers.get('content-security-policy')).toBe(CONTENT_SECURITY_POLICY)
    expect(headers.get('content-security-policy-report-only')).toBe(
      REPORT_ONLY_CONTENT_SECURITY_POLICY
    )
    expect(headers.get('reporting-endpoints')).toBe('csp="/api/csp-report"')
  })

  it("has a script-src without 'unsafe-inline' that carries every hash", () => {
    const policy =
      applySecurityHeaders(html(), 'r2').headers.get(
        'content-security-policy-report-only'
      ) ?? ''
    const scriptSrc = policy
      .split('; ')
      .find((directive) => directive.startsWith('script-src')) as string
    expect(scriptSrc).not.toContain("'unsafe-inline'")
    for (const value of CSP_SCRIPT_HASHES) expect(scriptSrc).toContain(value)
    expect(policy).toContain('report-uri /api/csp-report')
    expect(policy).toContain('report-to csp')
  })

  it('is absent on API responses, which keep the locked-down policy', () => {
    const { headers } = applySecurityHeaders(json(), 'r3')
    expect(headers.get('content-security-policy-report-only')).toBeNull()
    expect(headers.get('reporting-endpoints')).toBeNull()
    expect(headers.get('content-security-policy')).toBe(
      "default-src 'none'; frame-ancestors 'none'"
    )
  })
})
