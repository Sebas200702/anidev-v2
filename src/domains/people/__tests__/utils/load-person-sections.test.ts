import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  getDecade: vi.fn(),
  getPosition: vi.fn(),
  getVoices: vi.fn(),
  getCredits: vi.fn(),
  getStats: vi.fn(),
  getGallery: vi.fn(),
}))
vi.mock('@people/services', () => ({
  peopleBackdropService: { getPersonBackdropUrl: async () => undefined },
  peopleMediaService: { getGallery: m.getGallery },
  personDecadeService: { getAnime: m.getDecade },
  personPositionService: { getCredits: m.getPosition },
  personService: { getVoices: m.getVoices, getCredits: m.getCredits },
  personStatsService: { getStats: m.getStats },
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))

import { hasLoadFailure } from '@lib/observability/load-failure'
import { runWithRequestTiming } from '@lib/observability/request-timing'
import { loadPersonSections } from '@people/utils/load-person-sections'
import type { PersonProfile } from '@people/types'

const profile = {
  malId: 65,
  counts: { voices: 30, animeCredits: 10, mangaCredits: 0 },
} as PersonProfile
const page = { value: { list: [], total: 0 } }
const work = { malId: 5, title: 'Cowboy Bebop' }

beforeEach(() => {
  vi.clearAllMocks()
  m.getGallery.mockResolvedValue({ value: [{ id: 1 }] })
  m.getVoices.mockResolvedValue(page)
  m.getCredits.mockResolvedValue(page)
  m.getDecade.mockResolvedValue({ value: [work] })
  m.getPosition.mockResolvedValue({ value: [work] })
  m.getStats.mockResolvedValue({
    value: {
      animeByDecade: [{ decade: 2010, count: 100 }],
      positions: [{ name: 'Director', count: 7 }],
    },
  })
})

describe('loadPersonSections', () => {
  it('Overview never loads a filtered list', async () => {
    const sections = await loadPersonSections(profile, 'overview', 1)
    expect(m.getDecade).not.toHaveBeenCalled()
    expect(m.getPosition).not.toHaveBeenCalled()
    expect(sections.filtered).toBeUndefined()
  })

  it('loads the images on every tab, empty when the source fails', async () => {
    const loaded = await loadPersonSections(profile, 'media', 1)
    expect(m.getGallery).toHaveBeenCalledWith('staff', 65)
    expect(loaded.media).toEqual([{ id: 1 }])
    expect(m.getCredits).not.toHaveBeenCalled()
    expect(m.getVoices).not.toHaveBeenCalled()

    m.getGallery.mockRejectedValue(new Error('down'))
    const failed = await loadPersonSections(profile, 'overview', 1)
    expect(failed.media).toEqual([])
  })

  it('without a filter the tabs load their usual pages', async () => {
    await loadPersonSections(profile, 'roles', 2)
    expect(m.getVoices).toHaveBeenCalledWith(65, { page: 2, limit: 24 })
    await loadPersonSections(profile, 'credits', 1)
    expect(m.getCredits).toHaveBeenCalledWith(
      65,
      expect.objectContaining({ medium: 'anime', limit: 24 })
    )
    expect(m.getDecade).not.toHaveBeenCalled()
    expect(m.getPosition).not.toHaveBeenCalled()
  })

  it('a decade filter pages the decade list and skips the unfiltered lists', async () => {
    const sections = await loadPersonSections(profile, 'roles', 2, {
      kind: 'decade',
      decade: 2010,
    })
    expect(m.getDecade).toHaveBeenCalledWith(65, 2010, 24, 24)
    expect(m.getVoices).not.toHaveBeenCalled()
    expect(sections.filtered).toMatchObject({ total: 100, list: [work] })
  })

  it('a position filter pages the position list', async () => {
    const sections = await loadPersonSections(profile, 'credits', 1, {
      kind: 'position',
      position: 'Director',
    })
    expect(m.getPosition).toHaveBeenCalledWith(65, 'Director', 24, 0)
    expect(m.getCredits).not.toHaveBeenCalled()
    expect(sections.filtered).toMatchObject({ total: 7 })
  })
})

describe('load failure mark', () => {
  const failed = () =>
    runWithRequestTiming(async () => {
      await loadPersonSections(profile, 'overview', 1)
      return hasLoadFailure()
    })

  it('is set only when a source fails', async () => {
    await expect(failed()).resolves.toBe(false)
    m.getStats.mockRejectedValue(new Error('db'))
    await expect(failed()).resolves.toBe(true)
  })
})
