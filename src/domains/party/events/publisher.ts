/**
 * Publishes room events to every server process subscribed to the room.
 *
 * @module domains/party/events/publisher
 * @remarks
 * Uses `redis` directly so a failed publish is raised as a 503 instead of
 * being dropped: a lost event means members silently diverge.
 */
import { redis } from '@lib/cache'
import { partyLiveStateError } from '@party/errors'
import type { PartyEvent } from '@party/schemas'
import { partyChannelFor } from './channel'

/** Broadcasts `event` to the room's channel. */
export const publishPartyEvent = async (
  code: string,
  event: PartyEvent
): Promise<void> => {
  try {
    await redis.publish(partyChannelFor(code), JSON.stringify(event))
  } catch (error) {
    throw partyLiveStateError('[PUBLISH_PARTY_EVENT]', { code }, error)
  }
}
