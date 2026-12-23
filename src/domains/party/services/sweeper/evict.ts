/**
 * Takes out whoever closed the app without leaving.
 *
 * @module domains/party/services/sweeper/evict
 * @remarks
 * Their `left` event also ends any stream of theirs still open. Someone who
 * comes back simply joins again.
 */
import { memberStaleRepository } from '@party/repositories/member'
import { departMember } from '@party/services/departure'
import { logger } from '@utils/logger-util'

/** @returns How many people were taken out */
export const evictStaleMembers = async (): Promise<number> => {
  const stale = await memberStaleRepository.findStale()
  let total = 0
  // One by one: several may be of the same room, and its host moves in order.
  for (const { roomId, code, userId } of stale) {
    try {
      if (await departMember({ id: roomId, code }, userId, true)) total++
    } catch (error) {
      logger.warn({ err: error, code }, 'Party member not taken out')
    }
  }
  return total
}
