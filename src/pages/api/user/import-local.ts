/**
 * Guest progress upload.
 *
 * @module pages/api/user/import-local
 *
 * **Route:** `POST /api/user/import-local`
 *
 * **Authentication:** Any session, anonymous or account.
 *
 * Stores the device's local episode and manga progress right after its
 * anonymous user is created. Up to 200 + 200 items; the original `updatedAt`
 * is kept and a newer stored position wins. Progress only: the user's lists
 * are never touched.
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 200 | | `{ data: { imported: { episodes, manga } } }` |
 * | 400 | `VALIDATION_ERROR` | Body out of bounds or malformed |
 * | 401 | `AUTH_REQUIRED` | No session |
 *
 * @see {@link importLocalService.importLocal}
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import { importLocalRequestSchema } from '@user/schemas'
import type { ImportLocalBody } from '@user/schemas'
import { importLocalService } from '@user/services/import-local'

export const POST: APIRoute = withZodValidation(importLocalRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { body: ImportLocalBody } }) => {
      const userId = requireAuthSession(locals)
      const imported = await importLocalService.importLocal(
        userId,
        validated.body
      )
      return {
        data: { imported },
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    }
  )
)
