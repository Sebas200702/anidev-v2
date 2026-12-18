/**
 * The server config enables the anonymous plugin and wires the link hook.
 *
 * @module lib/auth/__tests__/anonymous-plugin
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
  },
}))
vi.mock('@db/client', () => ({ db: {} }))

const { linkAnonymousAccount } = vi.hoisted(() => ({
  linkAnonymousAccount: vi.fn(),
}))
vi.mock('@lib/auth/link-anonymous', () => ({ linkAnonymousAccount }))

const { auth } = await import('@lib/auth/server')
const { user } = await import('@db/schemas/auth-schema')

describe('auth server config', () => {
  it('registers the anonymous plugin and its sign-in endpoint', () => {
    const plugin = auth.options.plugins?.find((p) => p.id === 'anonymous')
    expect(plugin).toBeDefined()
    expect(typeof auth.api.signInAnonymous).toBe('function')
  })

  it('forwards onLinkAccount to the link service', async () => {
    const plugin = auth.options.plugins?.find((p) => p.id === 'anonymous') as {
      options: { onLinkAccount: (data: unknown) => Promise<void> }
    }
    const data = { anonymousUser: {}, newUser: {} }
    await plugin.options.onLinkAccount(data)
    expect(linkAnonymousAccount).toHaveBeenCalledWith(data)
  })

  it('keeps the plugin default of deleting the emptied anonymous user', () => {
    const plugin = auth.options.plugins?.find((p) => p.id === 'anonymous') as {
      options: { disableDeleteAnonymousUser?: boolean }
    }
    expect(plugin.options.disableDeleteAnonymousUser).toBeUndefined()
  })

  it('stores isAnonymous on the user table, nullable, defaulting to false', () => {
    expect(user.isAnonymous.notNull).toBe(false)
    expect(user.isAnonymous.default).toBe(false)
    expect(user.isAnonymous.name).toBe('is_anonymous')
  })
})
