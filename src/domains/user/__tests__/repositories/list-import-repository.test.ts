import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import { chainRecording } from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { transaction, txInsert } = vi.hoisted(() => ({
  transaction: vi.fn(),
  txInsert: vi.fn(),
}))
vi.mock('@db/client', () => ({ db: { transaction } }))

const { importListRepository } = await import('@user/repositories/list-import')

const makeRow = (animeId: number) => ({
  animeId,
  status: 'completed' as const,
  score: 8,
  episodesWatched: 12,
  updatedAt: new Date('2026-05-01T00:00:00Z'),
})

/** Concatenates the raw string chunks of a Drizzle `sql` fragment (columns are skipped). */
const sqlText = (value: unknown): string =>
  (value as { queryChunks: unknown[] }).queryChunks
    .map((chunk) =>
      typeof chunk === 'object' && chunk && 'value' in chunk
        ? String((chunk as { value: string[] }).value.join(''))
        : ''
    )
    .join('')

/** Makes each insert resolve to the given `returning` rows, in call order. */
const returningRows = (...batches: unknown[][]) => {
  const calls: Record<string, unknown[]>[] = []
  for (const batch of batches) {
    const { chain, calls: recorded } = chainRecording(batch)
    calls.push(recorded)
    txInsert.mockReturnValueOnce(chain)
  }
  return calls
}

beforeEach(() => {
  vi.clearAllMocks()
  transaction.mockImplementation((callback) => callback({ insert: txInsert }))
})

describe('importListRepository.importListEntries', () => {
  it('counts created and updated rows and ignores rows the guard skipped', async () => {
    returningRows([
      { animeId: 1, inserted: true },
      { animeId: 2, inserted: false },
    ])

    const result = await importListRepository.importListEntries('u1', [
      makeRow(1),
      makeRow(2),
      makeRow(3),
    ])

    expect(result).toEqual({ created: 1, updated: 1 })
  })

  it('stores the remote updatedAt and never writes is_favorite on conflict', async () => {
    const [calls] = returningRows([{ animeId: 1, inserted: true }])

    await importListRepository.importListEntries('u1', [makeRow(1)])

    const [values] = calls.values as [Record<string, unknown>[]]
    expect(values[0]).toMatchObject({
      userId: 'u1',
      animeId: 1,
      updatedAt: new Date('2026-05-01T00:00:00Z'),
    })
    const [conflict] = calls.onConflictDoUpdate as [
      { set: Record<string, unknown>; setWhere: unknown },
    ]
    expect(Object.keys(conflict.set).sort()).toEqual([
      'episodesWatched',
      'score',
      'status',
      'updatedAt',
    ])
    expect(sqlText(conflict.setWhere).replace(/\s+/g, ' ')).toContain(
      '< excluded.updated_at'
    )
    expect(values[0]).not.toHaveProperty('addedAt')
  })

  it('splits large imports into chunks of at most 1000 rows in one transaction', async () => {
    returningRows([], [], [])
    const rows = Array.from({ length: 2500 }, (_, index) => makeRow(index + 1))

    await importListRepository.importListEntries('u1', rows)

    expect(transaction).toHaveBeenCalledTimes(1)
    expect(txInsert).toHaveBeenCalledTimes(3)
  })

  it('wraps database failures in an InfraError', async () => {
    transaction.mockRejectedValue(new Error('db down'))

    await expect(
      importListRepository.importListEntries('u1', [makeRow(1)])
    ).rejects.toBeInstanceOf(InfraError)
  })
})
