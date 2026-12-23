/**
 * `POST /api/party-rooms/:code/asks/:askId` — body `{ isAccepted }`: a yes does what was
 * asked, a no forgets it (204). For whoever may do it by themselves; `409` when it
 * was already answered or no longer applies.
 *
 * @module pages/api/party-rooms/[code]/asks/[askId]
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withZodValidation } from '@http/with-validation'
import { answerPartyAskRequestSchema } from '@party/schemas'
import { partyAskService } from '@party/services/ask'
import { withNoContent } from '@/pages/api/party-rooms/_no-content'

export const POST: APIRoute = withZodValidation(answerPartyAskRequestSchema)(
  withNoContent(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: {
        params: { code: string; askId: string }
        body: { isAccepted: boolean }
      }
    }) => {
      const userId = requireAuthSession(locals)
      const { code, askId } = validated.params
      await partyAskService.answer(
        userId,
        code,
        askId,
        validated.body.isAccepted
      )
    }
  )
)
