/**
 * `POST /api/party-rooms/:code/chat` — body `{ text }`: say something to the room.
 * Answers the message (201). `403` when the chat is off or the caller may not
 * write; `429` when they write too fast.
 *
 * @module pages/api/party-rooms/[code]/chat
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { sendPartyChatRequestSchema } from '@party/schemas'
import { partyChatService } from '@party/services/chat'

export const POST: APIRoute = withZodValidation(sendPartyChatRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { params: { code: string }; body: { text: string } }
    }) => {
      const userId = requireAuthSession(locals)
      const { params, body } = validated
      return {
        data: await partyChatService.send(userId, params.code, body.text),
        status: 201,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    }
  )
)
