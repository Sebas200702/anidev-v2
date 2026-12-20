import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

const api = vi.hoisted(() => ({
  listUserAccounts: vi.fn(),
  listSessions: vi.fn(),
  setPassword: vi.fn(),
  changePassword: vi.fn(),
  revokeSession: vi.fn(),
  revokeOtherSessions: vi.fn(),
  unlinkAccount: vi.fn(),
}))
vi.mock('@lib/auth/server', () => ({ auth: { api } }))
vi.mock('@auth/config', () => ({
  getEnabledProviders: () => [
    { id: 'google', label: 'Google' },
    { id: 'github', label: 'GitHub' },
  ],
}))
vi.mock('@auth/services/password-policy', () => ({
  assertPasswordPolicy: vi.fn().mockResolvedValue(undefined),
}))
vi.mock('@auth/utils/device-name', () => ({
  describeDevice: (ua: string) => ({ device: `dev:${ua}` }),
}))

import { assertPasswordPolicy } from '@auth/services/password-policy'
import { accountSecurityService as service } from '@auth/services/account-security'

const headers = new Headers({ cookie: 'a=b' })
const user = { id: 'u1', name: 'Ann', email: 'a@x.io' }
const sessionAt = (createdAt: Date) =>
  ({ user, session: { createdAt } }) as never

beforeEach(() => {
  vi.clearAllMocks()
})

describe('accountSecurityService.getOverview', () => {
  it('reports password, unlink ability, providers and sorted sessions', async () => {
    api.listUserAccounts.mockResolvedValue([
      { providerId: 'credential' },
      { providerId: 'google' },
    ])
    api.listSessions.mockResolvedValue([
      { id: 's1', userAgent: 'old', updatedAt: '2024-01-01T00:00:00Z' },
      { id: 's2', userAgent: 'new', updatedAt: '2024-03-01T00:00:00Z' },
      { id: 's3', userAgent: 'cur', updatedAt: '2023-01-01T00:00:00Z' },
    ])
    const result = await service.getOverview(headers, 's3')
    expect(result.hasPassword).toBe(true)
    expect(result.canUnlink).toBe(true)
    expect(result.providers).toEqual([
      { id: 'google', label: 'Google', isLinked: true },
      { id: 'github', label: 'GitHub', isLinked: false },
    ])
    expect(result.sessions.map((s) => s.id)).toEqual(['s3', 's2', 's1'])
    expect(result.sessions[0]).toMatchObject({ isCurrent: true })
    expect(result.sessions[1]).toMatchObject({ isCurrent: false })
  })

  it('cannot unlink the only sign-in method', async () => {
    api.listUserAccounts.mockResolvedValue([{ providerId: 'google' }])
    api.listSessions.mockResolvedValue([])
    const result = await service.getOverview(headers, undefined)
    expect(result.hasPassword).toBe(false)
    expect(result.canUnlink).toBe(false)
  })
})

describe('accountSecurityService.changePassword', () => {
  it('sets the first password of a fresh session', async () => {
    const out = await service.changePassword(headers, sessionAt(new Date()), {
      newPassword: 'n',
    })
    expect(assertPasswordPolicy).toHaveBeenCalledWith('n', ['Ann', 'a@x.io'])
    expect(api.setPassword).toHaveBeenCalledWith({
      body: { newPassword: 'n' },
      headers,
    })
    expect([...out.keys()]).toEqual([])
  })

  it('refuses a first password from a stale session', async () => {
    const old = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
    await expect(
      service.changePassword(headers, sessionAt(old), { newPassword: 'n' })
    ).rejects.toMatchObject({ code: 'SESSION_NOT_FRESH' })
    expect(api.setPassword).not.toHaveBeenCalled()
  })

  it('changes the password and returns the new cookie headers', async () => {
    const returned = new Headers({ 'set-cookie': 'x=1' })
    api.changePassword.mockResolvedValue({ headers: returned })
    const out = await service.changePassword(headers, sessionAt(new Date()), {
      currentPassword: 'old',
      newPassword: 'n',
    })
    expect(out).toBe(returned)
    expect(api.changePassword).toHaveBeenCalledWith({
      body: {
        currentPassword: 'old',
        newPassword: 'n',
        revokeOtherSessions: true,
      },
      headers,
      returnHeaders: true,
    })
  })

  it('maps a wrong current password', async () => {
    api.changePassword.mockRejectedValue({ body: { code: 'INVALID_PASSWORD' } })
    await expect(
      service.changePassword(headers, sessionAt(new Date()), {
        currentPassword: 'bad',
        newPassword: 'n',
      })
    ).rejects.toMatchObject({ code: 'PASSWORD_INCORRECT' })
  })

  it('rethrows any other failure', async () => {
    const boom = new Error('boom')
    api.changePassword.mockRejectedValue(boom)
    await expect(
      service.changePassword(headers, sessionAt(new Date()), {
        currentPassword: 'o',
        newPassword: 'n',
      })
    ).rejects.toBe(boom)
  })
})

describe('accountSecurityService sessions', () => {
  it('revokes a known session by its token', async () => {
    api.listSessions.mockResolvedValue([{ id: 's1', token: 't1' }])
    await service.closeSession(headers, 's1')
    expect(api.revokeSession).toHaveBeenCalledWith({
      body: { token: 't1' },
      headers,
    })
  })

  it('ignores an unknown session', async () => {
    api.listSessions.mockResolvedValue([])
    await service.closeSession(headers, 'nope')
    expect(api.revokeSession).not.toHaveBeenCalled()
  })

  it('closes every other session', async () => {
    await service.closeOtherSessions(headers)
    expect(api.revokeOtherSessions).toHaveBeenCalledWith({ headers })
  })
})

describe('accountSecurityService.unlink', () => {
  it('unlinks a linked provider', async () => {
    api.listUserAccounts.mockResolvedValue([{ id: 'a1', providerId: 'google' }])
    await service.unlink(headers, 'google')
    expect(api.unlinkAccount).toHaveBeenCalledWith({
      body: { accountId: 'a1' },
      headers,
    })
  })

  it('does nothing for a provider that is not linked', async () => {
    api.listUserAccounts.mockResolvedValue([])
    await service.unlink(headers, 'google')
    expect(api.unlinkAccount).not.toHaveBeenCalled()
  })

  it('maps the last-account error', async () => {
    api.listUserAccounts.mockResolvedValue([{ id: 'a1', providerId: 'google' }])
    api.unlinkAccount.mockRejectedValue({
      body: { code: 'FAILED_TO_UNLINK_LAST_ACCOUNT' },
    })
    await expect(service.unlink(headers, 'google')).rejects.toMatchObject({
      code: 'LAST_SIGN_IN_METHOD',
    })
  })

  it('maps a stale session', async () => {
    api.listUserAccounts.mockRejectedValue({
      body: { code: 'SESSION_NOT_FRESH' },
    })
    await expect(service.unlink(headers, 'google')).rejects.toMatchObject({
      code: 'SESSION_NOT_FRESH',
    })
  })

  it('rethrows unknown errors', async () => {
    const boom = new Error('x')
    api.listUserAccounts.mockRejectedValue(boom)
    await expect(service.unlink(headers, 'google')).rejects.toBe(boom)
  })
})

describe('accountSecurityService.changePassword guards', () => {
  const fresh = sessionAt(new Date())

  it('rejects a missing current password when the account has one', async () => {
    api.listUserAccounts.mockResolvedValue([{ providerId: 'credential' }])
    await expect(
      service.changePassword(headers, fresh, {
        newPassword: 'brand-new-pass-1',
      })
    ).rejects.toMatchObject({ code: 'PASSWORD_INCORRECT' })
    expect(api.setPassword).not.toHaveBeenCalled()
  })

  it('rejects a new password equal to the current one', async () => {
    await expect(
      service.changePassword(headers, fresh, {
        currentPassword: 'same-pass-12345',
        newPassword: 'same-pass-12345',
      })
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
    expect(api.changePassword).not.toHaveBeenCalled()
  })

  it('still sets a first password on a social-only account', async () => {
    api.listUserAccounts.mockResolvedValue([{ providerId: 'google' }])
    await service.changePassword(headers, fresh, {
      newPassword: 'brand-new-pass-1',
    })
    expect(api.setPassword).toHaveBeenCalled()
  })
})
