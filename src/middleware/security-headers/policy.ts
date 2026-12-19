/**
 * Content Security Policy emitted as a real HTTP header for documents.
 *
 * @module middleware/security-headers/policy
 * @remarks
 * Re-exported from `@config/security-headers` so `base-layout.astro` and
 * middleware share the exact same policy without inverting `@shared -> @middleware`.
 */
export {
  buildContentSecurityPolicy,
  buildReportOnlyContentSecurityPolicy,
  CONTENT_SECURITY_POLICY,
  getSentryOrigin,
  META_CONTENT_SECURITY_POLICY,
  REPORT_ONLY_CONTENT_SECURITY_POLICY,
} from '@config/security-headers'
