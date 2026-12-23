/**
 * "I pressed play on this page, and I am in a room."
 *
 * @module domains/party/services/open/service
 * @remarks
 * The whole decision happens here, on the live queue: jump to it when it is
 * queued, put it on, line it up for who may add but not pick, ask, or say it
 * is blocked. One request, before the room's page is painted.
 */
import { randomUUID } from 'node:crypto'
import { playbackStateStore } from '@party/cache/playback-state'
import { queueStateStore } from '@party/cache/queue-state'
import { partyNothingToPlay } from '@party/errors'
import { neededPermissions } from '@party/policies/command'
import type { PartyCommand } from '@party/schemas'
import { partyAskService } from '@party/services/ask'
import { partyCommandService } from '@party/services/command'
import { loadPageItem } from '@party/services/page-item'
import {
  requirePermissions,
  resolveActiveRoom,
} from '@party/services/room-access'
import type { PartyPermission, PartyPermissionLevels } from '@party/types'
import {
  type PlayerPage,
  parsePlayerPage,
} from '@party/utils/parse-player-page'
import { BaseError } from '@shared/errors'

/** What came of it. */
export type OpenResult =
  | { outcome: 'playing' | 'queued' | 'asked' }
  | { outcome: 'blocked'; permission: PartyPermission }

const MAX_TRIES = 5

const readLive = async (code: string) => {
  const [queue, playback] = await Promise.all([
    queueStateStore.get(code),
    playbackStateStore.get(code),
  ])
  return { queue, playback, nowMs: Date.now() }
}

type Live = Awaited<ReturnType<typeof readLive>>
type Body =
  | Pick<Extract<PartyCommand, { type: 'setCurrent' }>, 'type' | 'payload'>
  | Pick<Extract<PartyCommand, { type: 'enqueue' }>, 'type' | 'payload'>

/** Line it up instead of putting it on: it may be added but not picked. */
const isOnlyAdding = ({ playback }: Live, levels: PartyPermissionLevels) =>
  !!playback?.uid && levels.pick === 'block' && levels.add !== 'block'

const planOpen = async (
  page: PlayerPage,
  live: Live,
  levels: PartyPermissionLevels
): Promise<Body> => {
  const { queue, playback } = live
  const uid = queue.order.find(
    (entry) => queue.items[entry]?.resourceId === page.resourceId
  )
  if (uid) return { type: 'setCurrent', payload: { uid } }
  const item = await loadPageItem(page)
  if (!item) throw partyNothingToPlay(page.resourceId)
  const isPutOn = playback?.uid && !isOnlyAdding(live, levels)
  return {
    type: 'enqueue',
    payload: { items: [item], ...(isPutOn && { position: 'now' as const }) },
  }
}

const isStale = (error: unknown) =>
  error instanceof BaseError && error.code === 'PARTY_STALE_REVISION'

const attempt = async (
  userId: string,
  code: string,
  page: PlayerPage,
  isReplacing: boolean
): Promise<OpenResult> => {
  const room = await resolveActiveRoom(code)
  const levels = await requirePermissions(room, userId)
  const live = await readLive(code)
  const current = live.queue.items[live.playback?.uid ?? '']
  if (current?.resourceId === page.resourceId) return { outcome: 'playing' }

  const envelope = () => ({ id: randomUUID(), baseRevision: room.revision })
  const body = await planOpen(page, live, levels)
  if (isReplacing && levels.remove === 'allow' && body.type === 'enqueue') {
    await partyCommandService.submit(userId, code, {
      ...envelope(),
      type: 'clear',
    })
    return attempt(userId, code, page, false)
  }
  const command: PartyCommand = { ...envelope(), ...body }
  const needed = neededPermissions(command, { ...live, actorId: userId })
  const permission = needed.find((name) => levels[name] === 'block')
  if (permission) return { outcome: 'blocked', permission }
  if (needed.some((name) => levels[name] === 'ask')) {
    await partyAskService.ask(userId, code, command)
    return { outcome: 'asked' }
  }
  await partyCommandService.submit(userId, code, command)
  const isQueued =
    body.type === 'enqueue' && !body.payload.position && !!live.playback?.uid
  return { outcome: isQueued ? 'queued' : 'playing' }
}

export const partyOpenService = {
  /**
   * @param isReplacing - Empties the queue first; ignored for who may not
   * @throws DomainError `PARTY_NOTHING_TO_PLAY` when the page plays nothing
   */
  async open(
    userId: string,
    code: string,
    path: string,
    isReplacing = false
  ): Promise<OpenResult> {
    const page = parsePlayerPage(path)
    if (!page) throw partyNothingToPlay(path)
    for (let tries = 1; ; tries++) {
      try {
        return await attempt(userId, code, page, isReplacing)
      } catch (error) {
        // Somebody changed the room in between: decide again on what it is now.
        if (!isStale(error) || tries === MAX_TRIES) throw error
      }
    }
  },
}
