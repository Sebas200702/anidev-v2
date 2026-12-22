/**
 * @module domains/party/__tests__/session/support
 */
import { NO_SESSION } from '@party/session/store'
import type { PartyMember, PartySessionState } from '@party/session/types'
import type { PartyQueueItem } from '@party/schemas'

export const createMember = (
  userId: string,
  change: Partial<PartyMember> = {}
): PartyMember => ({
  userId,
  name: userId.toUpperCase(),
  avatar: null,
  role: 'listener',
  overrides: {},
  canChat: null,
  joinedAt: '2026-12-22T00:00:00.000Z',
  ...change,
})

export const createItem = (
  uid: string,
  change: Partial<PartyQueueItem> = {}
): PartyQueueItem => ({
  uid,
  kind: 'trailer',
  resourceId: `trailer:${uid}`,
  title: `Title ${uid}`,
  payload: { youtubeId: uid },
  ...change,
})

export const createRoom = (
  change: Partial<PartySessionState> = {}
): PartySessionState => ({
  ...NO_SESSION,
  code: 'ABCDEFGH',
  userId: 'me',
  name: 'Club',
  revision: 5,
  members: [
    createMember('ari', { role: 'host' }),
    createMember('me'),
    createMember('noa'),
  ],
  items: { a: createItem('a'), b: createItem('b') },
  order: ['a', 'b'],
  playback: {
    uid: 'a',
    status: 'playing',
    positionAt: { position: 10, wallClock: 1000 },
    rate: 1,
  },
  ...change,
})
