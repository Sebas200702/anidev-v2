/**
 * @module domains/party/__tests__/session/manage.test
 */
import { toast } from '@components/toaster'
import {
  setMemberLevel,
  setMemberRole,
  setRoleLevels,
} from '@party/session/manage'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMember, createRoom } from './support'

vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))

const fetchMock = vi.fn()
const state = () => partySessionStore.getState()
const noa = () => {
  const member = state().members.find(({ userId }) => userId === 'noa')
  if (!member) throw new Error('noa is not in the room')
  return member
}
const answerWith = (status: number) =>
  fetchMock.mockImplementation(async () => new Response(null, { status }))
const lastBody = () => JSON.parse(fetchMock.mock.lastCall?.[1].body)

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
  vi.mocked(toast).mockClear()
  partySessionStore.setState(
    createRoom({
      members: [createMember('me', { role: 'host' }), createMember('noa')],
    })
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
  partySessionStore.setState(NO_SESSION)
})

it('adds up quick changes and forgets one that goes back to the role', async () => {
  answerWith(204)
  void setMemberLevel(noa(), 'skip', 'allow')
  void setMemberLevel(noa(), 'seek', 'ask')
  expect(noa().overrides).toEqual({ skip: 'allow', seek: 'ask' })
  await setMemberLevel(noa(), 'skip', 'ask')
  expect(lastBody()).toEqual({ overrides: { seek: 'ask' } })
})

it('puts things back when the server refuses', async () => {
  answerWith(500)
  await setMemberRole('noa', 'dj')
  expect(noa().role).toBe('listener')
  const before = state().rolePermissions
  await setRoleLevels({ listener: { rate: 'allow' } })
  expect(state().rolePermissions).toEqual(before)
  expect(vi.mocked(toast).mock.calls.map(([input]) => input.kind)).toEqual([
    'error',
    'error',
  ])
})

it('sends only what changed of the roles', async () => {
  answerWith(200)
  await setRoleLevels({ listener: { rate: 'allow' } })
  expect(lastBody()).toEqual({
    rolePermissions: { listener: { rate: 'allow' } },
  })
  expect(state().rolePermissions.listener).toMatchObject({
    rate: 'allow',
    add: 'allow',
  })
})
