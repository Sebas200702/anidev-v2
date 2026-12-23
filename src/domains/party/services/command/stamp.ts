/**
 * Marks queued items with who added them.
 *
 * @module domains/party/services/command/stamp
 * @remarks
 * Taken from the session, so a client can never claim somebody else queued
 * something. The name and picture stay with the item after the person leaves.
 */
import { memberRepository } from '@party/repositories/member'
import type { PartyCommand } from '@party/schemas'
import {
  ADDER_AVATAR_MAX,
  ADDER_NAME_MAX,
} from '@party/schemas/media-item-schema'

const findAdder = async (roomId: number, actorId: string) => {
  const view = await memberRepository.findView(roomId, actorId)
  if (!view) return undefined
  const { name, avatar } = view
  return {
    name: name.slice(0, ADDER_NAME_MAX),
    avatar: avatar && avatar.length <= ADDER_AVATAR_MAX ? avatar : null,
  }
}

export const stampItems = async (
  command: PartyCommand,
  roomId: number,
  actorId: string
): Promise<PartyCommand> => {
  if (command.type !== 'enqueue') return command
  const adder = await findAdder(roomId, actorId)
  const stamp = { addedBy: actorId, ...(adder && { adder }) }
  const items = command.payload.items.map((item) => ({ ...item, ...stamp }))
  return { ...command, payload: { ...command.payload, items } }
}
