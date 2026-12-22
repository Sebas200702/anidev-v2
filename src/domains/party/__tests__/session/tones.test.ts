/**
 * @module domains/party/__tests__/session/tones.test
 */
import { withTones } from '@party/session/tones'
import { describe, expect, it } from 'vitest'
import { createMember } from './support'

const at = (minute: number) => `2026-12-22T00:0${minute}:00.000Z`
const tones = (members: ReturnType<typeof withTones>) =>
  Object.fromEntries(members.map(({ userId, tone }) => [userId, tone]))

describe('withTones', () => {
  const room = withTones([
    createMember('noa', { joinedAt: at(2) }),
    createMember('mika', { joinedAt: at(1) }),
    createMember('ari', { role: 'host', joinedAt: at(3) }),
  ])

  it('starts with the host and follows the order of arrival', () => {
    expect(tones(room)).toEqual({ ari: 0, mika: 1, noa: 2 })
  })

  it('keeps everyone as they were and fills the first gap', () => {
    const next = withTones([
      ...room.filter(({ userId }) => userId !== 'mika'),
      createMember('kenji', { joinedAt: at(5) }),
    ])
    expect(tones(next)).toEqual({ ari: 0, kenji: 1, noa: 2 })
  })
})
