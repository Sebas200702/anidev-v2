/**
 * Tests for the lazy dossier panel lookup.
 *
 * @module domains/search/__tests__/services/home-trending-panel
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const getDossier = vi.hoisted(() => vi.fn())
vi.mock('@search/services/home-trending/service', () => ({
  homeTrendingService: { getDossier },
}))

const { getDossierEntry, isTrendingKind } = await import(
  '@search/services/home-trending/panel'
)

describe('getDossierEntry', () => {
  beforeEach(() => {
    getDossier.mockReset()
    getDossier.mockResolvedValue([
      { kind: 'anime', title: 'A' },
      { kind: 'manga', title: 'M' },
    ])
  })

  it('returns the entry of the requested catalog', async () => {
    expect(await getDossierEntry('manga')).toMatchObject({ title: 'M' })
  })

  it('answers undefined for a catalog that is not part of the dossier', async () => {
    expect(await getDossierEntry('nope')).toBeUndefined()
    expect(await getDossierEntry(undefined)).toBeUndefined()
    expect(getDossier).not.toHaveBeenCalled()
  })

  it('answers undefined for a pick that is currently unavailable', async () => {
    expect(await getDossierEntry('staff')).toBeUndefined()
  })

  it('recognises the eight catalogs', () => {
    expect(isTrendingKind('music')).toBe(true)
    expect(isTrendingKind('toString')).toBe(false)
  })
})
