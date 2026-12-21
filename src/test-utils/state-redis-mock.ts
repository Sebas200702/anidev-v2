/**
 * Test helper: the minimal `redis` client stub the party state stores use.
 *
 * @module test-utils/state-redis-mock
 * @remarks
 * Build it inside `vi.hoisted` so the `@lib/cache` mock can reference it:
 * `const redis = await vi.hoisted(async () => (await import('@/test-utils/state-redis-mock')).createStateRedisMock())`.
 */
import { vi } from 'vitest'

export const createStateRedisMock = () => ({
  get: vi.fn(),
  set: vi.fn(),
  del: vi.fn(),
  expire: vi.fn(),
})
