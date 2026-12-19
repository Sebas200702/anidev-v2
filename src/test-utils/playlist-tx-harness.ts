/**
 * Test helper: stubbed `db` plus transaction handle for playlist repository tests.
 *
 * @module test-utils/playlist-tx-harness
 * @remarks
 * Build it inside `vi.hoisted` so the `@db/client` mock can reference it:
 * `const h = await vi.hoisted(async () => (await import('@/test-utils/playlist-tx-harness')).createPlaylistTxHarness())`.
 */
import { beforeEach, vi } from 'vitest'

export const createPlaylistTxHarness = () => {
  const tx = {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    execute: vi.fn(),
  }
  const dbMock = {
    select: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    transaction: vi.fn(),
  }
  return { tx, dbMock }
}

/** Resets every mock and routes `db.transaction` to the harness `tx` before each test. */
export const resetPlaylistTxEachTest = (
  harness: ReturnType<typeof createPlaylistTxHarness>
) => {
  beforeEach(() => {
    vi.resetAllMocks()
    harness.dbMock.transaction.mockImplementation((cb) => cb(harness.tx))
  })
}
