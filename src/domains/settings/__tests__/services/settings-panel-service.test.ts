import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

const mocks = vi.hoisted(() => ({
  loadThemeSettings: vi.fn(),
  loadProfileStep: vi.fn(),
  getOverview: vi.fn(),
  list: vi.fn(),
  isEmailEnabled: vi.fn(),
}))
vi.mock('@user/services/onboarding', () => ({
  loadThemeSettings: mocks.loadThemeSettings,
  loadProfileStep: mocks.loadProfileStep,
}))
vi.mock('@auth/services/account-security', () => ({
  accountSecurityService: { getOverview: mocks.getOverview },
}))
vi.mock('@search/services/search-history', () => ({
  searchHistoryService: { list: mocks.list },
}))
vi.mock('@lib/email', () => ({ isEmailEnabled: mocks.isEmailEnabled }))

import { loadPanel } from '@settings/services/settings-panel'

const user = { id: 'u1', email: 'a@x.io', emailVerified: true }
const locals = (withUser: boolean) =>
  ({
    user: withUser ? user : undefined,
    session: withUser ? { id: 's1' } : undefined,
  }) as never
const headers = new Headers()

beforeEach(() => vi.clearAllMocks())

describe('loadPanel', () => {
  it('loads theme settings with the user id', async () => {
    mocks.loadThemeSettings.mockResolvedValue({ mode: 'dark' })
    expect(await loadPanel('theme', locals(true), headers)).toEqual({
      kind: 'theme',
      props: { mode: 'dark', userId: 'u1' },
    })
    expect(mocks.loadThemeSettings).toHaveBeenCalledWith('u1')
  })

  it('loads theme settings for a guest', async () => {
    mocks.loadThemeSettings.mockResolvedValue({})
    const out = await loadPanel('theme', locals(false), headers)
    expect(out).toEqual({ kind: 'theme', props: { userId: undefined } })
  })

  it('returns shortcuts without data', async () => {
    expect(await loadPanel('shortcuts', locals(false), headers)).toEqual({
      kind: 'shortcuts',
    })
  })

  it.each([
    [true, true],
    [false, false],
  ])('data panel knows sign-in (%s)', async (signed, expected) => {
    expect(await loadPanel('data', locals(signed), headers)).toEqual({
      kind: 'data',
      props: { isSignedIn: expected },
    })
  })

  it('counts the searches of a signed-in user', async () => {
    mocks.list.mockResolvedValue([1, 2, 3])
    expect(await loadPanel('privacy', locals(true), headers)).toEqual({
      kind: 'privacy',
      props: { searches: 3, isSignedIn: true },
    })
    expect(mocks.list).toHaveBeenCalledWith('u1', 100)
  })

  it('does not count searches for a guest', async () => {
    expect(await loadPanel('privacy', locals(false), headers)).toEqual({
      kind: 'privacy',
      props: { searches: undefined, isSignedIn: false },
    })
    expect(mocks.list).not.toHaveBeenCalled()
  })

  it.each(['profile', 'security'] as const)(
    '%s needs an account',
    async (kind) => {
      expect(await loadPanel(kind, locals(false), headers)).toBeUndefined()
    }
  )

  it('loads the profile step', async () => {
    mocks.loadProfileStep.mockResolvedValue({ name: 'Ann' })
    expect(await loadPanel('profile', locals(true), headers)).toEqual({
      kind: 'profile',
      props: { name: 'Ann' },
    })
  })

  it('loads the security overview with the current session', async () => {
    mocks.getOverview.mockResolvedValue({ hasPassword: true })
    mocks.isEmailEnabled.mockReturnValue(true)
    expect(await loadPanel('security', locals(true), headers)).toEqual({
      kind: 'security',
      props: {
        security: { hasPassword: true },
        email: 'a@x.io',
        isVerified: true,
        canVerify: true,
      },
    })
    expect(mocks.getOverview).toHaveBeenCalledWith(headers, 's1')
  })

  it('returns nothing without a panel', async () => {
    expect(await loadPanel(undefined, locals(true), headers)).toBeUndefined()
  })
})
