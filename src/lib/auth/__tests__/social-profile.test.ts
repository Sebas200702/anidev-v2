import { beforeEach, describe, expect, it, vi } from 'vitest'
import { chainResolving } from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const { select, insert, values, onConflictDoNothing, error } = vi.hoisted(
  () => {
    const onConflictDoNothing = vi.fn().mockResolvedValue(undefined)
    const values = vi.fn(() => ({ onConflictDoNothing }))
    return {
      select: vi.fn(),
      insert: vi.fn(() => ({ values })),
      values,
      onConflictDoNothing,
      error: vi.fn(),
    }
  }
)
vi.mock('@db/client', () => ({ db: { select, insert } }))
vi.mock('@utils/logger-util', () => ({ logger: { error } }))

const { buildSocialProfile, bootstrapSocialProfile } = await import(
  '@lib/auth/social-profile'
)

describe('buildSocialProfile', () => {
  it.each([
    ['Ada Lovelace', 'Ada', 'Lovelace'],
    ['  María José  de la Cruz ', 'María', 'José de la Cruz'],
    ['Cher', 'Cher', ''],
    ['   ', 'User', ''],
  ])('splits %j', (name, first, last) => {
    expect(
      buildSocialProfile({ id: 'u1', name, image: 'https://lh3/x' })
    ).toEqual({
      id: 'u1',
      userId: 'u1',
      name: first,
      lastName: last,
      avatar: 'https://lh3/x',
    })
  })
})

describe('bootstrapSocialProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('ignores password accounts', async () => {
    await bootstrapSocialProfile({ providerId: 'credential', userId: 'u1' })
    expect(select).not.toHaveBeenCalled()
  })

  it.each(['google', 'discord', 'twitch', 'github'])(
    'inserts the profile idempotently for a %s account',
    async (providerId) => {
      select.mockReturnValue(
        chainResolving([{ id: 'u1', name: 'Ada Lovelace', image: null }])
      )
      await bootstrapSocialProfile({ providerId, userId: 'u1' })
      expect(values).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'u1', name: 'Ada', lastName: 'Lovelace' })
      )
      expect(onConflictDoNothing).toHaveBeenCalled()
    }
  )

  it('logs instead of throwing on failure', async () => {
    select.mockImplementation(() => {
      throw new Error('db down')
    })
    await expect(
      bootstrapSocialProfile({ providerId: 'google', userId: 'u1' })
    ).resolves.toBeUndefined()
    expect(error).toHaveBeenCalled()
  })
})
