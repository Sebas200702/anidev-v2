/**
 * Security headers applied to every response.
 *
 * @module middleware/security-headers/service
 */
import { env } from '@config/env'
import { CAST_RECEIVER_PATH, receiverPolicy } from '@config/security-headers'
import { API_CONTENT_SECURITY_POLICY, REPORTING_ENDPOINTS } from './constants'
import {
  CONTENT_SECURITY_POLICY,
  REPORT_ONLY_CONTENT_SECURITY_POLICY,
} from './policy'

export const applySecurityHeaders = <T>(
  response: T,
  requestId: string,
  pathname?: string
): T => {
  if (!(response instanceof Response)) return response
  response.headers.set('x-request-id', requestId)
  response.headers.set('x-content-type-options', 'nosniff')
  response.headers.set('x-frame-options', 'DENY')
  response.headers.set('referrer-policy', 'strict-origin-when-cross-origin')
  const contentType = response.headers.get('content-type') ?? ''
  const isHtml = contentType.includes('text/html')
  const htmlPolicy =
    pathname === CAST_RECEIVER_PATH
      ? receiverPolicy(CONTENT_SECURITY_POLICY)
      : CONTENT_SECURITY_POLICY
  response.headers.set(
    'content-security-policy',
    isHtml ? htmlPolicy : API_CONTENT_SECURITY_POLICY
  )
  if (isHtml) {
    response.headers.set(
      'content-security-policy-report-only',
      REPORT_ONLY_CONTENT_SECURITY_POLICY
    )
    response.headers.set('reporting-endpoints', REPORTING_ENDPOINTS)
  }
  if (env.NODE_ENV === 'production') {
    response.headers.set(
      'strict-transport-security',
      'max-age=63072000; includeSubDomains; preload'
    )
  }
  return response
}
