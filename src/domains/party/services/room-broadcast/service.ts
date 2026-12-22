/**
 * Best-effort event broadcast for room mutations.
 *
 * @module domains/party/services/room-broadcast/service
 * @remarks
 * The database change is already committed when a membership event goes out, so
 * a failed publish is logged instead of failing the request: clients converge
 * on the next snapshot (reconnect) rather than seeing a 503 for a join that
 * actually happened.
 */
import { publishPartyEvent } from '@party/events'
import type { PartyEvent } from '@party/schemas'
import { logger } from '@utils/logger-util'

export const broadcast = async (code: string, event: PartyEvent) => {
  try {
    await publishPartyEvent(code, event)
  } catch (error) {
    logger.warn(
      { err: error, code, type: event.type },
      'Party broadcast failed'
    )
  }
}
