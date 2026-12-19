/**
 * Test helper: a queued Drizzle `db` stub for repository unit tests.
 *
 * @module test-utils/db-queue-harness
 * @remarks
 * Every query the repository starts consumes the next entry of `results`. Build it inside
 * `vi.hoisted` so the `@db/client` mock can reference it:
 * `const h = await vi.hoisted(async () => (await import('@/test-utils/db-queue-harness')).createDbQueueHarness())`.
 */
import { beforeEach, vi } from 'vitest'
import { chainResolving } from '@shared/__tests__/helpers/drizzle-mock'

export const createDbQueueHarness = () => {
  /** Results consumed, in order, by every query the repository starts. */
  const results: unknown[] = []
  const next = () => chainResolving(results.shift())
  const builders = {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  }
  const db = { ...builders, transaction: vi.fn() }
  const reset = () => {
    results.length = 0
    for (const fn of Object.values(builders))
      fn.mockReset().mockImplementation(next)
    db.transaction.mockReset().mockImplementation((cb) => cb(builders))
  }
  return { results, builders, db, reset }
}

/** Registers the per-test reset of a {@link createDbQueueHarness} harness. */
export const resetDbQueueEachTest = (harness: { reset: () => void }) => {
  beforeEach(() => harness.reset())
}
