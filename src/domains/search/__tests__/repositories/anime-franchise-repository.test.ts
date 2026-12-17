/**
 * Unit test of the franchise walk row cap: hitting it throws so the caller
 * degrades to one group per anime (S19).
 *
 * @module domains/search/__tests__/repositories/anime-franchise-repository
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const execute = vi.fn()
const warn = vi.fn()
vi.mock('@db/client', () => ({ db: { execute } }))
vi.mock('@utils/logger-util', () => ({ logger: { warn } }))

const { animeFranchiseRepository, FRANCHISE_MAX_ROWS } = await import(
  '@search/repositories/anime-franchise/repository'
)

describe('groupByFranchise row cap', () => {
  beforeEach(() => vi.clearAllMocks())

  it('throws and warns when the walk exceeds the cap', async () => {
    execute.mockResolvedValue({
      rows: Array.from({ length: FRANCHISE_MAX_ROWS + 1 }, (_, i) => ({
        a: i,
        b: null,
      })),
    })
    await expect(
      animeFranchiseRepository.groupByFranchise([1, 2])
    ).rejects.toMatchObject({ code: expect.any(String) })
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('returns components under the cap without warning', async () => {
    execute.mockResolvedValue({ rows: [{ a: 1, b: null }] })
    await expect(
      animeFranchiseRepository.groupByFranchise([1])
    ).resolves.toEqual([[1]])
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('franchiseComponents (S23)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns every walked node, not only the seeds', async () => {
    execute.mockResolvedValue({
      rows: [
        { a: 1, b: null },
        { a: 2, b: null },
        { a: 3, b: null },
        { a: 1, b: 2 },
        { a: 2, b: 3 },
      ],
    })
    await expect(
      animeFranchiseRepository.franchiseComponents([1])
    ).resolves.toEqual([[1, 2, 3]])
  })

  it('returns nothing for no seeds without querying', async () => {
    await expect(
      animeFranchiseRepository.franchiseComponents([])
    ).resolves.toEqual([])
    expect(execute).not.toHaveBeenCalled()
  })
})
