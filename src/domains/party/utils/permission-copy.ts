/**
 * How the interface names each permission and level.
 *
 * @module domains/party/utils/permission-copy
 */
import type { PartyPermission, PartyPermissionLevel } from '@party/types'

export const PERMISSION_COPY: Record<
  PartyPermission,
  { title: string; hint: string }
> = {
  add: {
    title: 'Add content',
    hint: 'Put episodes, songs, trailers or chapters in the queue',
  },
  order: {
    title: 'Change the order',
    hint: 'Move anything up or down the queue',
  },
  remove: {
    title: 'Remove from the queue',
    hint: 'Take out what others added, or clear it',
  },
  play: {
    title: 'Play and pause',
    hint: 'Stops or resumes it for everyone',
  },
  skip: {
    title: 'Next and previous',
    hint: 'Moves the room to another item',
  },
  pick: {
    title: 'Pick what plays',
    hint: 'Jump straight to any item in the queue',
  },
  seek: {
    title: 'Move the timeline',
    hint: 'Go back or forward inside an item',
  },
  rate: {
    title: 'Change the speed',
    hint: 'Sets the speed for the whole room',
  },
}

/** The two groups the permissions are listed in. */
export const PERMISSION_GROUPS: readonly {
  title: string
  permissions: readonly PartyPermission[]
}[] = [
  { title: 'Queue', permissions: ['add', 'order', 'remove'] },
  { title: 'Playback', permissions: ['play', 'skip', 'pick', 'seek', 'rate'] },
]

export const LEVEL_COPY: Record<PartyPermissionLevel, string> = {
  allow: 'Allow',
  ask: 'Ask first',
  block: 'Block',
}
