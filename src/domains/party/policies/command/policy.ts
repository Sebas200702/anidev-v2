/**
 * Which permission a command needs.
 *
 * @module domains/party/policies/command/policy
 * @remarks
 * Most commands need fixed permissions, checked before anything is locked
 * ({@link staticPermissions}). Two depend on the live queue and are decided
 * with it ({@link checkCommand}): taking an item back, and moving on because
 * the item ended — every member's player reports that, whatever they may do.
 */
import { ENDED_MIN_PROGRESS } from '@party/constants'
import type { PartyCommand, PartyPlaybackState } from '@party/schemas'
import type { PartyPermission, PartyPermissionLevels } from '@party/types'
import type { QueueState } from '@party/utils/apply-queue'
import { derivePosition } from '@party/utils/playback-position'

/** What {@link checkCommand} decides with. */
export interface CommandCheckContext {
  actorId: string
  permissions: PartyPermissionLevels
  queue: QueueState
  playback: PartyPlaybackState | undefined
  nowMs: number
}

type LiveContext = Omit<CommandCheckContext, 'permissions'>

/** What placing something ahead of the others takes, besides adding it. */
const PLACING = {
  end: [],
  next: ['order'],
  now: ['pick'],
} as const satisfies Record<string, readonly PartyPermission[]>

/** Permissions the command always needs, whatever is in the queue. */
export const staticPermissions = (command: PartyCommand): PartyPermission[] => {
  switch (command.type) {
    case 'play':
      return command.payload?.position === undefined
        ? ['play']
        : ['play', 'seek']
    case 'pause':
      return ['play']
    case 'seek':
      return ['seek']
    case 'rate':
      return ['rate']
    case 'setCurrent':
      return ['pick']
    case 'enqueue':
      return ['add', ...PLACING[command.payload.position ?? 'end']]
    case 'move':
      return ['order']
    case 'clear':
      return ['remove']
    case 'previous':
      return ['skip']
    case 'next':
      return command.payload ? [] : ['skip']
    case 'remove':
      return []
  }
}

/** Whether the room itself is about at the end of what is playing. */
const hasEnded = ({ queue, playback, nowMs }: LiveContext) => {
  const duration = playback?.uid
    ? queue.items[playback.uid]?.durationSeconds
    : undefined
  if (!playback || !duration) return false
  return derivePosition(playback, nowMs) >= duration * ENDED_MIN_PROGRESS
}

const livePermissions = (
  command: PartyCommand,
  context: LiveContext
): PartyPermission[] => {
  if (command.type === 'next' && command.payload) {
    return hasEnded(context) ? [] : ['skip']
  }
  if (command.type !== 'remove') return []
  const { uid } = command.payload
  const isOwn = context.queue.items[uid]?.addedBy === context.actorId
  const isCurrent = context.playback?.uid === uid
  return [
    ...(isOwn ? [] : (['remove'] as const)),
    ...(isCurrent ? (['skip'] as const) : []),
  ]
}

/** Every permission `command` needs, given what is in the queue. */
export const neededPermissions = (
  command: PartyCommand,
  context: LiveContext
): PartyPermission[] => [
  ...staticPermissions(command),
  ...livePermissions(command, context),
]

/** The first permission the actor may not use by themselves, if any. */
export const checkCommand = (
  command: PartyCommand,
  context: CommandCheckContext
): PartyPermission | undefined =>
  neededPermissions(command, context).find(
    (permission) => context.permissions[permission] !== 'allow'
  )
