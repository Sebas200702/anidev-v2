/**
 * Role and permission changes: toast, Undo and questions (T18, T33, T34, C3-C5, C21, C22).
 *
 * @module domains/party/__tests__/session/manage-feedback.test
 */
import { confirmAction } from '@components/confirm'
import { dismissToast } from '@components/toaster'
import {
  resetMemberLevels,
  setMemberLevel,
  setMemberRole,
  setRoleLevels,
} from '@party/session/manage'
import {
  applyListenerPreset,
  changeMemberRole,
  closeForEveryone,
  handOverRoom,
  resetPermissions,
  takeOutMember,
} from '@party/session/manage-ask'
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

const state = () => partySessionStore.getState()
const noa = () => {
  const member = state().members.find(({ userId }) => userId === 'noa')
  if (!member) throw new Error('noa is not in the room')
  return member
}
const calls = () =>
  m.callParty.mock.calls.map(([method, path, body]) => [method, path, body])
const bodies = () => calls().map(([, , body]) => body)

const open = (change = {}) => {
  partySessionStore.setState(NO_SESSION)
  partySessionStore.setState(
    createRoom({
      members: [
        createMember('me', { role: 'host' }),
        createMember('noa', change),
      ],
    })
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  m.callParty.mockResolvedValue(reply())
  vi.mocked(confirmAction).mockResolvedValue('confirm')
  open()
})

describe('a role change', () => {
  it('says so, and Undo returns role and overrides', async () => {
    open({ overrides: { skip: 'allow' } })
    await setMemberRole('noa', 'dj')
    expect(lastToast()).toMatchObject({
      kind: 'success',
      title: 'NOA is a DJ now',
      action: { label: 'Undo' },
    })
    await pressAction()
    await settle()
    expect(bodies().slice(1)).toEqual([
      { role: 'listener' },
      { overrides: { skip: 'allow' } },
    ])
    expect(noa()).toMatchObject({
      role: 'listener',
      overrides: { skip: 'allow' },
    })
    expect(toasts()).toHaveLength(1)
  })

  it('shows the failure with Retry, and no success', async () => {
    m.callParty.mockResolvedValue(refuse())
    await setMemberRole('noa', 'dj')
    expect(noa().role).toBe('listener')
    expect(toasts()).toHaveLength(1)
    expect(lastToast()).toMatchObject({
      kind: 'error',
      title: 'That did not go through',
      action: { label: 'Retry' },
    })
    m.callParty.mockResolvedValue(reply())
    await pressAction()
    await settle()
    expect(noa().role).toBe('dj')
  })

  it('asks only when custom permissions would be lost', async () => {
    await changeMemberRole('noa', 'dj')
    expect(confirmAction).not.toHaveBeenCalled()
    open({ overrides: { skip: 'allow' } })
    m.callParty.mockClear()
    vi.mocked(confirmAction).mockResolvedValue(null)
    await changeMemberRole('noa', 'dj')
    expect(confirmAction).toHaveBeenCalledTimes(1)
    expect(m.callParty).not.toHaveBeenCalled()
    expect(noa().role).toBe('listener')
  })
})

describe('permission changes', () => {
  it('undoes one level', async () => {
    await setMemberLevel(noa(), 'skip', 'allow')
    expect(lastToast().title).toBe("NOA's permissions changed")
    await pressAction()
    await settle()
    expect(bodies().at(-1)).toEqual({ overrides: {} })
    expect(noa().overrides).toEqual({})
  })

  it('asks before a reset, and Undo brings the changes back', async () => {
    open({ overrides: { skip: 'allow' } })
    vi.mocked(confirmAction).mockResolvedValueOnce(null)
    await resetPermissions('noa')
    expect(m.callParty).not.toHaveBeenCalled()
    await resetPermissions('noa')
    expect(noa().overrides).toEqual({})
    await pressAction()
    await settle()
    expect(noa().overrides).toEqual({ skip: 'allow' })
  })

  it('has nothing to ask when a reset loses nothing', async () => {
    await resetPermissions('noa')
    expect(confirmAction).not.toHaveBeenCalled()
  })

  it('undoes the room rules', async () => {
    const before = state().rolePermissions.listener.rate
    await setRoleLevels({ listener: { rate: 'allow' } })
    expect(lastToast()).toMatchObject({ title: 'Room permissions changed' })
    await pressAction()
    await settle()
    expect(bodies().at(-1)).toEqual({
      rolePermissions: { listener: { rate: before } },
    })
  })

  it('asks before a preset only over a mix of one’s own', async () => {
    await applyListenerPreset('watch')
    expect(confirmAction).not.toHaveBeenCalled()
    await setRoleLevels({ listener: { rate: 'allow' } })
    m.callParty.mockClear()
    vi.mocked(confirmAction).mockResolvedValue(null)
    await applyListenerPreset('open')
    expect(confirmAction).toHaveBeenCalledTimes(1)
    expect(m.callParty).not.toHaveBeenCalled()
  })
})

describe('what cannot be taken back', () => {
  it.each([
    [
      'handing over',
      handOverRoom,
      'noa',
      ['POST', '/ABCDEFGH/host', { userId: 'noa' }],
    ],
    [
      'removing',
      takeOutMember,
      'noa',
      ['DELETE', '/ABCDEFGH/members/noa', undefined],
    ],
  ] as const)('asks before %s', async (_name, run, userId, call) => {
    vi.mocked(confirmAction).mockResolvedValueOnce(null)
    await run(userId)
    expect(m.callParty).not.toHaveBeenCalled()
    await run(userId)
    expect(calls()).toEqual([call])
  })

  it('says who was removed, with nothing to undo', async () => {
    await takeOutMember('noa')
    expect(lastToast()).toMatchObject({
      kind: 'removed',
      title: 'NOA was removed',
    })
    expect(lastToast().action).toBeUndefined()
  })

  it('asks before closing the room', async () => {
    vi.mocked(confirmAction).mockResolvedValueOnce(null)
    await closeForEveryone()
    expect(m.callParty).not.toHaveBeenCalled()
    await closeForEveryone()
    expect(calls()).toEqual([['POST', '/ABCDEFGH/close', undefined]])
  })
})

it('does not retry in another room', async () => {
  m.callParty.mockResolvedValue(refuse())
  await resetMemberLevels('noa')
  partySessionStore.setState({ code: 'OTHER' })
  m.callParty.mockClear()
  await pressAction()
  expect(m.callParty).not.toHaveBeenCalled()
})

describe('what changed later', () => {
  const undoOf = () => {
    const { action } = lastToast()
    return async () => {
      await action?.run()
      await settle()
    }
  }

  it('keeps a role given after a permission change', async () => {
    await setMemberLevel(noa(), 'skip', 'allow')
    const undo = undoOf()
    await setMemberRole('noa', 'dj')
    m.callParty.mockClear()
    await undo()
    expect(noa().role).toBe('dj')
    expect(m.callParty).not.toHaveBeenCalled()
  })

  it('undoes only the overrides it changed', async () => {
    await setMemberLevel(noa(), 'skip', 'allow')
    const undo = undoOf()
    partySessionStore.setState(({ members }) => ({
      members: members.map((one) =>
        one.userId === 'noa'
          ? { ...one, overrides: { ...one.overrides, rate: 'allow' } }
          : one
      ),
    }))
    await undo()
    expect(noa().overrides).toEqual({ rate: 'allow' })
  })

  it('keeps overrides set after the role on its Undo', async () => {
    open({ overrides: { rate: 'allow' } })
    await setMemberRole('noa', 'dj')
    const undo = undoOf()
    await setMemberLevel(noa(), 'skip', 'block')
    await undo()
    expect(noa()).toMatchObject({
      role: 'listener',
      overrides: { rate: 'allow', skip: 'block' },
    })
    expect(bodies().at(-1)).toEqual({
      overrides: { rate: 'allow', skip: 'block' },
    })
  })

  it('keeps a newer role', async () => {
    await setMemberRole('noa', 'dj')
    const undo = undoOf()
    partySessionStore.setState(({ members }) => ({
      members: members.map((one) =>
        one.userId === 'noa' ? { ...one, role: 'listener' as const } : one
      ),
    }))
    m.callParty.mockClear()
    await undo()
    expect(m.callParty).not.toHaveBeenCalled()
  })

  it.each([
    ['succeeds', reply()],
    ['is refused too', refuse()],
  ])('drops a Retry once a newer change %s', async (_name, answer) => {
    m.callParty.mockResolvedValueOnce(refuse())
    await setMemberLevel(noa(), 'skip', 'allow')
    const stale = lastToast().action
    m.callParty.mockResolvedValue(answer)
    await setMemberLevel(noa(), 'skip', 'ask')
    expect(dismissToast).toHaveBeenCalledWith('party-manage')
    m.callParty.mockClear()
    await stale?.run()
    await settle()
    expect(m.callParty).not.toHaveBeenCalled()
  })
})

describe('a refused change beside an accepted one', () => {
  const errors = () => toasts().filter(({ kind }) => kind === 'error')
  const refuseFirst = () => m.callParty.mockResolvedValueOnce(refuse())

  it('reverts a role and keeps the later permission', async () => {
    refuseFirst()
    await Promise.all([
      setMemberRole('noa', 'dj'),
      setMemberLevel(noa(), 'skip', 'block'),
    ])
    expect(noa()).toMatchObject({
      role: 'listener',
      overrides: { skip: 'block' },
    })
    expect(errors()).toHaveLength(1)
    m.callParty.mockClear()
    await errors()[0]?.action?.run()
    await settle()
    expect(bodies()).toEqual([{ role: 'dj' }])
  })

  it('reverts one rule and keeps the other', async () => {
    const { rate } = state().rolePermissions.listener
    refuseFirst()
    await Promise.all([
      setRoleLevels({ listener: { rate: 'allow' } }),
      setRoleLevels({ listener: { skip: 'allow' } }),
    ])
    expect(state().rolePermissions.listener).toMatchObject({
      rate,
      skip: 'allow',
    })
    expect(errors()).toHaveLength(1)
  })

  it('says nothing of a rule a newer change replaced', async () => {
    refuseFirst()
    await Promise.all([
      setRoleLevels({ listener: { rate: 'allow' } }),
      setRoleLevels({ listener: { rate: 'ask' } }),
    ])
    expect(state().rolePermissions.listener.rate).toBe('ask')
    expect(errors()).toEqual([])
  })

  it('goes back to what was accepted when both are refused', async () => {
    const { rate } = state().rolePermissions.listener
    m.callParty.mockResolvedValue(refuse())
    await Promise.all([
      setRoleLevels({ listener: { rate: 'allow' } }),
      setRoleLevels({ listener: { rate: 'block' } }),
    ])
    expect(state().rolePermissions.listener.rate).toBe(rate)
  })

  it('keeps the accepted one when the newer is refused', async () => {
    m.callParty.mockResolvedValueOnce(reply()).mockResolvedValue(refuse())
    await Promise.all([
      setMemberLevel(noa(), 'skip', 'allow'),
      setMemberLevel(noa(), 'skip', 'block'),
    ])
    expect(noa().overrides).toEqual({ skip: 'allow' })
    expect(errors()).toHaveLength(1)
  })

  it('retries only the permission nothing replaced', async () => {
    refuseFirst()
    await setMemberLevel(noa(), 'skip', 'allow')
    const retry = lastToast().action
    await setMemberLevel(noa(), 'rate', 'allow')
    m.callParty.mockClear()
    await retry?.run()
    await settle()
    // The newer permission stays.
    expect(bodies()).toEqual([{ overrides: { skip: 'allow', rate: 'allow' } }])
  })
})
