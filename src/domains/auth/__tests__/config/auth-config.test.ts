import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    GITHUB_CLIENT_ID: 'id',
    GITHUB_CLIENT_SECRET: 's',
    DISCORD_CLIENT_ID: 'id',
    DISCORD_CLIENT_SECRET: 's',
    TWITCH_CLIENT_ID: 'id',
  },
}))

const { getEnabledProviders, isProviderEnabled } = await import('@auth/config')

describe('sign-in providers', () => {
  it('offers only those with both credentials', () => {
    expect(getEnabledProviders().map(({ id }) => id)).toEqual([
      'discord',
      'github',
    ])
    expect(isProviderEnabled('twitch')).toBe(false)
  })
})
