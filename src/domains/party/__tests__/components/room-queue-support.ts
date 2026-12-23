/**
 * Fixtures shared by the room queue tests.
 *
 * @module domains/party/__tests__/components/room-queue-support
 */
import { createItem, createMember } from './room-test-support'

const items = {
  a: createItem('a', { addedBy: 'noa' }),
  b: createItem('b', { addedBy: 'me' }),
  c: createItem('c', { addedBy: 'noa' }),
  d: createItem('d', { addedBy: 'noa' }),
}
const playingB = {
  uid: 'b',
  status: 'paused' as const,
  positionAt: { position: 1, wallClock: 1 },
  rate: 1,
}
export const queue = {
  items,
  order: ['a', 'b', 'c', 'd'],
  playback: playingB,
}
export const asHost = [
  createMember('me', { role: 'host' }),
  createMember('noa', { name: 'Noa' }),
]
export const button = (host: HTMLElement, label: string) =>
  host.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)
