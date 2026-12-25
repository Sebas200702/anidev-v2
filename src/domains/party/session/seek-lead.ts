/**
 * How far ahead of the room a seek has to land.
 *
 * @module domains/party/session/seek-lead
 * @remarks
 * A seek on a stream buffers before it plays, and the room keeps moving in
 * the meantime. The device learns that cost from the gap it finds after a
 * seek and aims that far ahead the next time, so repeated seeks converge.
 */
/** No seek is worth more than this much buffering. */
export const MAX_LEAD_SECONDS = 10

/** Lead after seeing `gap` seconds (room ahead of device) once a seek settled. */
export const adjustLead = (lead: number, gap: number): number =>
  Math.min(MAX_LEAD_SECONDS, Math.max(0, lead + gap))
