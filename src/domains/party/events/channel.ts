/**
 * Pub/Sub channel naming.
 *
 * @module domains/party/events/channel
 */

/** Channel carrying every event of one room. */
export const partyChannelFor = (code: string) => `party:room:${code}:events`
