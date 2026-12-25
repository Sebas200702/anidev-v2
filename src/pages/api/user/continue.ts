/**
 * `GET /api/user/continue` — the "continue where you left off" list of the
 * signed-in user: the latest unfinished episode per anime and the manga in
 * progress, newest first, at most 20. Never cached (per user).
 *
 * `meta.dismissed` lists the titles removed from the list, and
 * `DELETE /api/user/continue?kind=anime|manga&id=` removes one (progress is
 * kept; newer progress brings it back). It answers `previousAt`, the removal
 * date it replaced; `PUT /api/user/continue?kind=&id=[&at=previousAt]` undoes
 * the removal, leaving that date (or none) in place.
 *
 * @module pages/api/user/continue
 *
 * | Status | When |
 * |--------|------|
 * | 200 | `{ data: ContinueItem[] }`, `{ data: { removed: true, previousAt } }` or `{ data: { restored: true } }` |
 * | 400 | Invalid `kind`, `id` or `at` on `DELETE` / `PUT` |
 * | 401 | No session |
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import {
  continueDismissResponseSchema,
  continueResponseSchema,
  continueRestoreResponseSchema,
  deleteContinueRequestSchema,
  getContinueRequestSchema,
  putContinueRequestSchema,
} from '@user/schemas'
import { continueService } from '@user/services/continue'

export const GET: APIRoute = withZodValidation(getContinueRequestSchema)(
  withErrorHandling(
    async ({ locals }: APIContext) => {
      const userId = requireAuthSession(locals)
      const [items, dismissed] = await Promise.all([
        continueService.list(userId),
        continueService.dismissed(userId),
      ])
      return {
        data: items,
        status: 200,
        meta: { count: items.length, dismissed },
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    },
    { responseSchema: continueResponseSchema }
  )
)

export const DELETE: APIRoute = withZodValidation(deleteContinueRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { query: { kind: 'anime' | 'manga'; id: number } }
    }) => {
      const userId = requireAuthSession(locals)
      const { kind, id } = validated.query
      const previousAt = await continueService.dismiss(userId, kind, id)
      return {
        data: { removed: true as const, previousAt: previousAt ?? null },
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    },
    { responseSchema: continueDismissResponseSchema }
  )
)

export const PUT: APIRoute = withZodValidation(putContinueRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: {
        query: { kind: 'anime' | 'manga'; id: number; at?: string }
      }
    }) => {
      const userId = requireAuthSession(locals)
      const { kind, id, at } = validated.query
      await continueService.restore(userId, kind, id, at)
      return {
        data: { restored: true as const },
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    },
    { responseSchema: continueRestoreResponseSchema }
  )
)
