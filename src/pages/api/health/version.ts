/**
 * Public release-version endpoint.
 *
 * @module pages/api/health/version
 *
 * **Route:** `GET /api/health/version` (public via the `/api/health` prefix)
 *
 * Reports the `package.json` version baked into the running build, the same
 * source the header and footer read. The deploy workflow polls it to know when
 * the new release serves traffic before purging the Cloudflare HTML cache.
 * Responses are `no-store` so the poll always reaches the origin.
 *
 * **Success response — `200 OK`**
 * ```typescript
 * { data: { version: '0.66.0' }, status: 200, meta: {} }
 * ```
 *
 * @see {@link withErrorHandling}
 */
import { NO_STORE_CACHE_CONTROL } from '@http/public-cache'
import { withErrorHandling } from '@http/with-error-handling'
import { APP_VERSION } from '@config/version'

/** Returns the running release version with `Cache-Control: no-store`. */
export const GET = withErrorHandling(() => ({
  data: { version: APP_VERSION },
  status: 200,
  headers: new Headers({ 'Cache-Control': NO_STORE_CACHE_CONTROL }),
}))
