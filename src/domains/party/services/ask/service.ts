/**
 * "Noa wants to skip": asking for something you may not do by yourself.
 *
 * @module domains/party/services/ask/service
 * @remarks
 * An ask keeps the whole command for a minute. Whoever may do it by themselves
 * can answer; the first answer counts, and a yes runs the command.
 */
import { randomUUID } from 'node:crypto'
import { askStore } from '@party/cache/ask-store'
import { askThrottle } from '@party/cache/burst-throttle'
import { playbackStateStore } from '@party/cache/playback-state'
import { queueStateStore } from '@party/cache/queue-state'
import { ASK_WINDOW_SECONDS } from '@party/constants'
import { partyAskGone } from '@party/errors'
import { neededPermissions } from '@party/policies/command'
import type { PartyAsk, PartyCommand } from '@party/schemas'
import { stampItems } from '@party/services/command'
import {
  missingPermission,
  requirePermissions,
  resolveActiveRoom,
} from '@party/services/room-access'
import { broadcast } from '@party/services/room-broadcast'
import type { PartyPermissionLevels } from '@party/types'
import { RateLimitedError } from '@shared/errors/rate-limited-error'
import { aboutCommand } from './about'
import { runAsk } from './run'

const readLive = async (code: string) => {
  const [queue, playback] = await Promise.all([
    queueStateStore.get(code),
    playbackStateStore.get(code),
  ])
  return { queue, playback, nowMs: Date.now() }
}

/** 403 when any of the permissions is not at one of `levels`. */
const assertLevels = (
  names: PartyAsk['permissions'],
  have: PartyPermissionLevels,
  levels: readonly string[]
) => {
  const missing = names.find((name) => !levels.includes(have[name]))
  if (missing) throw missingPermission(missing, have)
}

export const partyAskService = {
  async ask(
    userId: string,
    code: string,
    command: PartyCommand
  ): Promise<{ id: string }> {
    const room = await resolveActiveRoom(code)
    const levels = await requirePermissions(room, userId)
    const live = await readLive(code)
    const permissions = neededPermissions(command, { ...live, actorId: userId })
    assertLevels(permissions, levels, ['allow', 'ask'])
    if (!(await askThrottle.take(code, userId))) {
      throw new RateLimitedError(ASK_WINDOW_SECONDS)
    }
    const id = randomUUID()
    await askStore.add(code, {
      id,
      userId,
      permissions,
      command: await stampItems(command, room.id, userId),
      uid: live.playback?.uid ?? null,
    })
    const about = aboutCommand(command, live.queue)
    const ask: PartyAsk = { id, userId, permissions, about }
    await broadcast(code, { type: 'ask', data: { action: 'new', ask } })
    return { id }
  },

  async answer(
    userId: string,
    code: string,
    askId: string,
    isAccepted: boolean
  ): Promise<void> {
    const room = await resolveActiveRoom(code)
    const levels = await requirePermissions(room, userId)
    const ask = await askStore.find(code, askId)
    if (!ask) throw partyAskGone(code, askId)
    assertLevels(ask.permissions, levels, ['allow'])
    if (!(await askStore.claim(code, askId))) throw partyAskGone(code, askId)

    const tell = (outcome: 'accepted' | 'declined' | 'late') =>
      broadcast(code, {
        type: 'ask',
        data: { action: 'answered', id: askId, answeredBy: userId, outcome },
      })
    if (!isAccepted) return tell('declined')
    try {
      // They may have left, or been blocked, since they asked.
      const theirs = await requirePermissions(room, ask.userId)
      assertLevels(ask.permissions, theirs, ['allow', 'ask'])
      await runAsk({ id: room.id, code }, ask, levels)
    } catch (error) {
      await tell('late')
      throw error
    }
    await tell('accepted')
  },
}
