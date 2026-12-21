/**
 * Test helper: a `db` stub exposing only `select`, for read-only repository tests.
 *
 * @module test-utils/db-select-harness
 * @remarks
 * Build it inside `vi.hoisted` so the `@db/client` mock can reference it:
 * `const { select } = await vi.hoisted(async () => (await import('@/test-utils/db-select-harness')).createSelectHarness())`.
 */
import { vi } from 'vitest'

export const createSelectHarness = () => ({ select: vi.fn() })

/** A `db` stub exposing `select` and raw `execute`, for repositories that use both. */
export const createSelectExecuteHarness = () => ({
  select: vi.fn(),
  execute: vi.fn(),
})
