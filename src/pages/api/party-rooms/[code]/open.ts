/**
 * `POST /api/party-rooms/:code/open` — a member pressed play somewhere on the
 * site. Body: `{ path, isReplacing? }`, `path` being the playback page of an
 * episode, chapter or song.
 *
 * @module pages/api/party-rooms/[code]/open
 * @remarks
 * `200 { outcome }`: `playing`, `queued` (may add but not pick), `asked`, or
 * `blocked` with the `permission` missing. `404 PARTY_NOTHING_TO_PLAY` when that
 * page plays nothing.
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  type OpenPartyPageBody,
  openPartyPageRequestSchema,
} from '@party/schemas'
import { partyOpenService } from '@party/services/open'

export const POST: APIRoute = withZodValidation(openPartyPageRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { params: { code: string }; body: OpenPartyPageBody }
    }) => {
      const userId = requireAuthSession(locals)
      const { params, body } = validated
      return {
        data: await partyOpenService.open(
          userId,
          params.code,
          body.path,
          body.isReplacing
        ),
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    }
  )
)
