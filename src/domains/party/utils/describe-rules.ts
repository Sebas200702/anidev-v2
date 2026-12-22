/**
 * Who runs the queue, in a line for the host.
 *
 * @module domains/party/utils/describe-rules
 */
import type { PartyPermissionLevel } from '@party/types'
import { joinNames } from './join-names'

const ADDING: Record<PartyPermissionLevel, string> = {
  allow: 'Everyone can add.',
  ask: 'People ask before adding.',
  block: 'Only DJs can add.',
}

/** "Everyone can add. You and Mika run the queue." */
export const describeRules = (
  adding: PartyPermissionLevel,
  djs: readonly string[]
): string =>
  djs.length === 0 && adding === 'block'
    ? 'Only you run the queue.'
    : `${ADDING[adding]} ${joinNames(['You', ...djs])} run the queue.`
