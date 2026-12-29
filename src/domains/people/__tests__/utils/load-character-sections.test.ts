/**
 * Character page loader: overview head, full tab list, degraded sections.
 *
 * @module domains/people/__tests__/utils/load-character-sections
 */
import { hasLoadFailure } from '@lib/observability/load-failure'
import { runWithRequestTiming } from '@lib/observability/request-timing'
import { PEOPLE_OVERVIEW_LIMITS, PEOPLE_PAGE_SIZE } from '@people/constants'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  getAppearances: vi.fn(),
  getAppearanceCounts: vi.fn(),
  getCharacterBackdropUrl: vi.fn(),
  getGallery: vi.fn(),
  warn: vi.fn(),
}))
vi.mock('@people/services', () => ({
  characterService: {
    getAppearances: m.getAppearances,
    getAppearanceCounts: m.getAppearanceCounts,
  },
  peopleBackdropService: {
    getCharacterBackdropUrl: m.getCharacterBackdropUrl,
  },
  peopleMediaService: { getGallery: m.getGallery },
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: m.warn } }))

const { loadCharacterSections } = await import(
  '@people/utils/load-character-sections'
)

const head = {
  value: { list: [{ role: 'Main' }, { role: 'Cameo' }], total: 7 },
}
const full = { value: { list: [{ role: 'Main' }], total: 7 } }

beforeEach(() => {
  vi.resetAllMocks()
  m.getAppearances.mockImplementation(
    async (_id: number, { page }: { page: number }) =>
      page === 1 && m.getAppearances.mock.calls.length === 1 ? head : full
  )
  m.getAppearanceCounts.mockResolvedValue({ value: { anime: 4, manga: 3 } })
  m.getCharacterBackdropUrl.mockResolvedValue('https://img/bg.jpg')
  m.getGallery.mockResolvedValue({ value: [{ id: 1 }] })
})

describe('loadCharacterSections', () => {
  it('overview shows the head list, total, role, counts and backdrop', async () => {
    const result = await loadCharacterSections(5, 'overview', 1)

    expect(m.getAppearances).toHaveBeenCalledTimes(1)
    expect(m.getAppearances).toHaveBeenCalledWith(5, {
      page: 1,
      limit: PEOPLE_OVERVIEW_LIMITS.appearances,
    })
    expect(result).toEqual({
      appearances: head.value.list,
      total: 7,
      role: 'Main',
      counts: { anime: 4, manga: 3 },
      backdropUrl: 'https://img/bg.jpg',
      media: [{ id: 1 }],
      page: 1,
    })
  })

  it('the appearances tab pages the full list but keeps head facts', async () => {
    m.getAppearances.mockReset()
    m.getAppearances.mockResolvedValueOnce(head).mockResolvedValueOnce(full)

    const result = await loadCharacterSections(5, 'appearances', 3)

    expect(m.getAppearances).toHaveBeenLastCalledWith(5, {
      page: 3,
      limit: PEOPLE_PAGE_SIZE,
    })
    expect(result.appearances).toBe(full.value.list)
    expect(result.role).toBe('Main')
    expect(result.page).toBe(3)
  })

  it('the first appearances page is one fetch, not a head plus a list', async () => {
    m.getAppearances.mockReset()
    m.getAppearances.mockResolvedValue(full)

    const result = await loadCharacterSections(5, 'appearances', 1)

    expect(m.getAppearances).toHaveBeenCalledTimes(1)
    expect(m.getAppearances).toHaveBeenCalledWith(5, {
      page: 1,
      limit: PEOPLE_PAGE_SIZE,
    })
    expect(result.appearances).toBe(full.value.list)
    expect(result.total).toBe(7)
    expect(result.role).toBe('Main')
  })

  it('degrades to an empty list when every section fails', async () => {
    m.getAppearances.mockRejectedValue(new Error('db'))
    m.getAppearanceCounts.mockRejectedValue(new Error('db'))
    m.getCharacterBackdropUrl.mockRejectedValue(new Error('db'))
    m.getGallery.mockRejectedValue(new Error('db'))

    const result = await loadCharacterSections(5, 'overview', 1)

    expect(result).toEqual({
      appearances: [],
      total: 0,
      role: undefined,
      counts: null,
      backdropUrl: undefined,
      media: [],
      page: 1,
    })
    expect(m.warn).toHaveBeenCalledWith(
      expect.objectContaining({ section: 'appearances' }),
      'character section unavailable'
    )
  })

  it('an empty tab list falls back to no appearances', async () => {
    m.getAppearances.mockReset()
    m.getAppearances
      .mockResolvedValueOnce(head)
      .mockRejectedValueOnce(new Error('page failed'))

    const result = await loadCharacterSections(5, 'appearances', 2)

    expect(result.appearances).toEqual([])
    expect(result.total).toBe(7)
  })
})

describe('load failure mark', () => {
  const failed = () =>
    runWithRequestTiming(async () => {
      await loadCharacterSections(5, 'overview', 1)
      return hasLoadFailure()
    })

  it('is set only when a source fails', async () => {
    await expect(failed()).resolves.toBe(false)
    m.getCharacterBackdropUrl.mockRejectedValue(new Error('db'))
    await expect(failed()).resolves.toBe(true)
  })
})
