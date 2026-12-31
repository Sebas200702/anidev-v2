/**
 * Who runs the queue, in a line for the host.
 *
 * @module domains/party/utils/describe-rules
 */
import type { PartyPermissionLevel } from '@party/types'
import { joinNames } from './join-names'
import { clientText } from '@shared/i18n/translate/client'

const ADDING: Record<PartyPermissionLevel, string> = {
  allow: 'Everyone can add.',
  ask: 'People ask before adding.',
  block: 'Only DJs can add.',
}

/** "Everyone can add. You and Mika run the queue." */
export const describeRules = (
  adding: PartyPermissionLevel,
  djs: readonly string[]
): string => {
  if (djs.length === 0 && adding === 'block')
    return clientText('Only you run the queue.')
  const names = joinNames([clientText('You'), ...djs])
  const who =
    djs.length === 0
      ? clientText('You run the queue.')
      : clientText('{names} run the queue.', { names })
  return `${clientText(ADDING[adding])} ${who}`
}
