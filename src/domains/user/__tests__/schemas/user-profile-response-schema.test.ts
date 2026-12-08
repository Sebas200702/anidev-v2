/**
 * Direct tests for `userProfileResponseSchema`.
 *
 * @module domains/user/__tests__/schemas/user-profile-response-schema
 */
import { describe, expect, it, vi } from 'vitest'
vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
    LOG_LEVEL: 'silent',
  },
}))

const { userProfileResponseSchema } = await import('@user/schemas')
import { userProfileFixture } from '../fixtures/user-profile-response-fixtures'

const envelope = (data: unknown) => ({ data, status: 200 })
const parse = (data: unknown) =>
  userProfileResponseSchema.safeParse(envelope(data)).success

describe('userProfileResponseSchema', () => {
  it('accepts a complete profile', () => {
    expect(parse(userProfileFixture)).toBe(true)
  })

  it('accepts the minimal profile', () => {
    expect(parse({ id: 'a', name: 'A', lastName: 'B' })).toBe(true)
  })

  it('accepts an absolute avatar url', () => {
    expect(
      parse({ ...userProfileFixture, avatar: 'https://cdn.example.com/a.png' })
    ).toBe(true)
  })

  it('rejects a protocol-relative avatar', () => {
    expect(parse({ ...userProfileFixture, avatar: '//evil.test/a.png' })).toBe(
      false
    )
  })

  it('rejects an empty name', () => {
    expect(parse({ ...userProfileFixture, name: '' })).toBe(false)
  })

  it('rejects an unknown gender', () => {
    expect(parse({ ...userProfileFixture, gender: 'x' })).toBe(false)
  })

  it('rejects an unknown fanatic level', () => {
    expect(
      parse({
        ...userProfileFixture,
        preferences: { fanaticLevel: 'extreme' },
      })
    ).toBe(false)
  })

  it('rejects a missing id', () => {
    const { id: _id, ...rest } = userProfileFixture
    expect(parse(rest)).toBe(false)
  })
})
