/**
 * @module domains/party/__tests__/services/version-service.test
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  role: vi.fn(),
  change: vi.fn(),
}))
vi.mock('@party/services/room-access', () => ({
  resolveActiveRoom: async (code: string) => ({ id: 1, code }),
  requireMemberRole: mocks.role,
}))
vi.mock('@party/services/room-playback', () => ({
  changePlayback: mocks.change,
}))

import { partyVersionService } from '@party/services/version'

const waiting = {
  uid: 'a',
  status: 'loading',
  positionAt: { position: 0, wallClock: 1 },
  rate: 1,
}
const version = { key: 'sub:en', seconds: 1402 }
const set = async (playback: object, isReplacing?: boolean) => {
  let next: unknown
  mocks.change.mockImplementation(
    async (_room: unknown, decide: (now: object) => unknown) => {
      next = decide(playback)
    }
  )
  await partyVersionService.setVersion('noa', 'CODE', {
    uid: 'a',
    ...version,
    isReplacing,
  })
  return next
}

beforeEach(() => mocks.role.mockReset().mockResolvedValue('host'))

describe('partyVersionService', () => {
  it("takes the host's version as the room's", async () => {
    expect(await set(waiting)).toEqual({ ...waiting, version })
  })

  it('waits for the host, unless the room started without them', async () => {
    mocks.role.mockResolvedValue('listener')
    expect(await set(waiting)).toBeUndefined()
    const playing = { ...waiting, status: 'playing' }
    expect(await set(playing)).toEqual({ ...playing, version })
  })

  it('only changes it for a host left with nothing of that length', async () => {
    const fixed = { ...waiting, version: { key: 'sub:es', seconds: 1500 } }
    expect(await set(fixed)).toBeUndefined()
    expect(await set(fixed, true)).toEqual({ ...waiting, version })
    mocks.role.mockResolvedValue('dj')
    expect(await set(fixed, true)).toBeUndefined()
  })

  it('ignores a version of something else', async () => {
    expect(await set({ ...waiting, uid: 'b' })).toBeUndefined()
  })
})
