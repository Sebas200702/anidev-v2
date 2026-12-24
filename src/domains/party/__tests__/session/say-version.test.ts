/**
 * @module domains/party/__tests__/session/say-version.test
 */
import { startSayingVersion, versionToSay } from '@party/session/say-version'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { patchSession, resetSession } from '@player/engines/episode/session'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoom } from './support'

const m = vi.hoisted(() => ({ callParty: vi.fn() }))
vi.mock('@party/session/api', () => ({ callParty: m.callParty }))

const cut = { uid: 'a', key: 'sub:en', seconds: 1402, isApart: false }
const said = { uid: 'a', key: 'sub:en', seconds: 1402 }
const room = (userId: string, status: string, version?: typeof said) =>
  createRoom({
    userId,
    playback: {
      uid: 'a',
      status,
      positionAt: { position: 0, wallClock: 1 },
      rate: 1,
      ...(version && { version: { key: version.key, seconds: 1423 } }),
    },
  })

describe('versionToSay', () => {
  it('leaves it to the host while the room waits to start', () => {
    expect(versionToSay(room('ari', 'loading'), cut)).toEqual(said)
    expect(versionToSay(room('me', 'loading'), cut)).toBeUndefined()
    expect(versionToSay(room('me', 'playing'), cut)).toEqual(said)
  })

  it('says it again only for a host left without the one of the room', () => {
    const fixed = room('ari', 'playing', said)
    expect(versionToSay(fixed, cut)).toBeUndefined()
    expect(versionToSay(fixed, { ...cut, isApart: true })).toEqual({
      ...said,
      isReplacing: true,
    })
    expect(
      versionToSay(room('me', 'playing', said), { ...cut, isApart: true })
    ).toBeUndefined()
  })

  it('has nothing to say about another episode', () => {
    expect(
      versionToSay(room('ari', 'loading'), { ...cut, uid: 'b' })
    ).toBeUndefined()
    expect(versionToSay(room('ari', 'loading'), null)).toBeUndefined()
  })
})

describe('startSayingVersion', () => {
  let stop: () => void
  beforeEach(() => {
    vi.useFakeTimers()
    m.callParty.mockReset()
    partySessionStore.setState(room('ari', 'loading'))
    stop = startSayingVersion()
  })
  afterEach(() => {
    stop()
    resetSession()
    partySessionStore.setState({ ...NO_SESSION })
    vi.useRealTimers()
  })

  it('says it once it opens, and again until the room has it', () => {
    patchSession({ cut })
    patchSession({ isBuffering: true })
    expect(m.callParty).toHaveBeenCalledExactlyOnceWith(
      'POST',
      '/ABCDEFGH/version',
      said
    )
    vi.advanceTimersByTime(2000)
    expect(m.callParty).toHaveBeenCalledTimes(2)
    partySessionStore.setState(room('ari', 'loading', said))
    vi.advanceTimersByTime(4000)
    expect(m.callParty).toHaveBeenCalledTimes(2)
  })
})
