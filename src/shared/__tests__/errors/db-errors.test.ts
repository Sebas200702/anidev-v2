/**
 * Tests for the `wrapDb` database error wrapper.
 *
 * @module shared/__tests__/errors/db-errors
 * @remarks
 * Asserts `wrapDb` resolves `fn`'s value and, on failure (async or sync), throws exactly what
 * `dbError(tag, ctx, cause)` would build.
 */
import { describe, expect, it } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { dbError, wrapDb } from '@shared/errors/db-errors'

const caught = async (run: () => Promise<unknown>): Promise<unknown> => {
  try {
    await run()
  } catch (error) {
    return error
  }
  throw new Error('expected rejection')
}

describe('wrapDb', () => {
  it('resolves with the value returned by fn', async () => {
    await expect(wrapDb('[OP]', { id: 1 }, async () => 42)).resolves.toBe(42)
  })

  it('throws exactly the error dbError would build when fn rejects', async () => {
    const cause = new Error('driver down')
    const ctx = { malId: 7 }
    const actual = (await caught(() =>
      wrapDb('[OP]', ctx, async () => {
        throw cause
      })
    )) as InfraError
    const expected = dbError('[OP]', ctx, cause)

    expect(actual).toBeInstanceOf(InfraError)
    expect(actual.code).toBe(ErrorCodes.DB_ERROR)
    expect(actual.code).toBe(expected.code)
    expect(actual.message).toBe('Database error during [OP]')
    expect(actual.message).toBe(expected.message)
    expect(actual.details).toEqual(expected.details)
    expect(actual.cause).toBe(cause)
  })

  it('wraps a synchronous throw inside fn', async () => {
    const cause = new Error('sync boom')
    const actual = (await caught(() =>
      wrapDb('[SYNC]', {}, () => {
        throw cause
      })
    )) as InfraError

    expect(actual).toBeInstanceOf(InfraError)
    expect(actual.code).toBe(ErrorCodes.DB_ERROR)
    expect(actual.message).toBe('Database error during [SYNC]')
    expect(actual.cause).toBe(cause)
  })
})
