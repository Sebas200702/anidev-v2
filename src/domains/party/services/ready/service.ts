/**
 * Starts the room's clock once people can see the picture.
 *
 * @module domains/party/services/ready/service
 * @remarks
 * A new item waits at its first second (`loading`) while every device loads it
 * and says so. The clock starts when all of them did, or
 * {@link READY_WAIT_SECONDS} after the first: one slow phone does not hold the
 * room. There is no timer here: devices that are ready say it again until the
 * room starts.
 */
import { playbackStateStore } from '@party/cache/playback-state'
import { readyStore } from '@party/cache/ready-store'
import { withRoomLock } from '@party/cache/room-lock'
import { READY_WAIT_SECONDS } from '@party/constants'
import { memberRepository } from '@party/repositories/member'
import {
  roomRepository,
  roomRevisionRepository,
} from '@party/repositories/room'
import type { PartyPlaybackState } from '@party/schemas'
import {
  requireMemberRole,
  resolveActiveRoom,
} from '@party/services/room-access'
import { broadcast } from '@party/services/room-broadcast'

const isWaitingFor = (
  playback: PartyPlaybackState | undefined,
  uid: string
): playback is PartyPlaybackState =>
  playback?.status === 'loading' && playback.uid === uid

/** Starts it for everyone, unless the room moved on meanwhile. */
const start = (
  { id, code }: { id: number; code: string },
  uid: string,
  startedWaitingAt: number
) =>
  withRoomLock(code, async () => {
    const [room, playback] = await Promise.all([
      roomRepository.findPublicByCode(code),
      playbackStateStore.get(code),
    ])
    if (!room?.isActive || !isWaitingFor(playback, uid)) return
    const { position, wallClock } = playback.positionAt
    if (wallClock !== startedWaitingAt) return
    const revision = await roomRevisionRepository.advance(id, room.revision)
    if (revision === undefined) return
    const data: PartyPlaybackState = {
      ...playback,
      status: 'playing',
      positionAt: { position, wallClock: Date.now() },
    }
    await playbackStateStore.set(code, data)
    await broadcast(code, { type: 'playback', revision, data })
  })

export const partyReadyService = {
  /** `userId` has `uid` loaded. */
  async markReady(userId: string, code: string, uid: string): Promise<void> {
    const room = await resolveActiveRoom(code)
    await requireMemberRole(room.id, userId)
    const playback = await playbackStateStore.get(code)
    if (!isWaitingFor(playback, uid)) return
    const now = Date.now()
    const { wallClock } = playback.positionAt
    const ready = await readyStore.add(code, String(wallClock), userId, now)
    const isLongEnough = now - ready.firstAt >= READY_WAIT_SECONDS * 1000
    if (!isLongEnough) {
      const members = await memberRepository.list(room.id)
      if (members.some((member) => !ready.userIds.includes(member.userId)))
        return
    }
    await start(room, uid, wallClock)
  },
}
