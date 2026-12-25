/**
 * A room action that does not reach the server (T29).
 *
 * @module domains/party/__tests__/session/reach.test
 */
import { dismissToast } from '@components/toaster'
import { act as press, request } from '@party/session/request'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import {
  lastToast,
  pressAction,
  toasts,
} from '@player/__tests__/helpers/feedback'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { refuse, reply, settle } from './feedback-support'
import { createMember, createRoom } from './support'

const m = vi.hoisted(() => ({ callParty: vi.fn() }))
vi.mock('@config/env')
vi.mock('@party/session/api', () => ({ callParty: m.callParty }))
vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))
vi.mock('@components/confirm', () => ({ confirmAction: vi.fn() }))

beforeEach(() => {
  vi.clearAllMocks()
  partySessionStore.setState(NO_SESSION)
  partySessionStore.setState(
    createRoom({
      members: [createMember('me', { role: 'host' }), createMember('noa')],
    })
  )
})
const sent = () => m.callParty.mock.calls.map(([, , body]) => body)

describe('an action the room never heard', () => {
  it.each([0, 500, 429])('says so with Retry on %s', async (status) => {
    m.callParty.mockResolvedValue(refuse(status))
    press('play', { type: 'play' })
    await settle()
    expect(lastToast()).toMatchObject({
      id: 'party-reach',
      kind: 'error',
      title: 'Could not reach the room',
      action: { label: 'Retry' },
    })
    m.callParty.mockResolvedValue(reply())
    await pressAction()
    await settle()
    expect(sent().map((body) => body.type)).toEqual(['play', 'play'])
  })

  it('offers no Retry for a seek, which would be stale', async () => {
    m.callParty.mockResolvedValue(refuse())
    press('seek', { type: 'seek', payload: { position: 3 } })
    await settle()
    expect(lastToast().action).toBeUndefined()
  })

  it('keeps quiet for a seek a newer one superseded', async () => {
    m.callParty.mockResolvedValueOnce(refuse()).mockResolvedValue(reply())
    press('seek', { type: 'seek', payload: { position: 3 } })
    press('seek', { type: 'seek', payload: { position: 9 } })
    await settle()
    expect(toasts()).toEqual([])
  })

  it('does not replay a skip once the item changed', async () => {
    m.callParty.mockResolvedValue(refuse())
    press('skip', { type: 'next' })
    await settle()
    partySessionStore.setState(({ playback }) => ({
      playback: playback && { ...playback, uid: 'b' },
    }))
    await pressAction()
    await settle()
    expect(sent()).toHaveLength(1)
  })

  it('leaves a refusal to the denied card', async () => {
    m.callParty.mockResolvedValue(
      refuse(403, { details: { permission: 'play' } })
    )
    await expect(request(['play'], { type: 'play' })).resolves.toBe('blocked')
    expect(partySessionStore.getState().denied).toBe('play')
    expect(toasts()).toEqual([])
  })
})

describe('a Retry that went stale', () => {
  const failThen = async (run: () => unknown) => {
    m.callParty.mockResolvedValueOnce(refuse())
    run()
    await settle()
    return lastToast().action
  }
  const retryOf = async (action: ReturnType<typeof lastToast>['action']) => {
    m.callParty.mockClear()
    await action?.run()
    await settle()
    return sent().map((body) => body.type)
  }

  it('drops a failed pause after a later play', async () => {
    const stale = await failThen(() => press('play', { type: 'pause' }))
    press('play', { type: 'play' })
    await settle()
    expect(dismissToast).toHaveBeenCalledWith('party-reach')
    expect(await retryOf(stale)).toEqual([])
  })

  it('does not pause what somebody else paused and played', async () => {
    const stale = await failThen(() => press('play', { type: 'pause' }))
    partySessionStore.setState(({ playback }) => ({
      playback: playback && { ...playback, status: 'paused' },
    }))
    expect(await retryOf(stale)).toEqual([])
  })

  it('offers no Retry for a clear, which needs a new question', async () => {
    await failThen(() => press('remove', { type: 'clear' }))
    expect(lastToast().action).toBeUndefined()
  })

  it('keeps the Retry of an enqueue after other commands', async () => {
    const retry = await failThen(() =>
      press('add', { type: 'enqueue', payload: { items: [] } })
    )
    press('play', { type: 'play' })
    await settle()
    expect(await retryOf(retry)).toEqual(['enqueue'])
  })
})
