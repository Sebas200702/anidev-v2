/**
 * Unit tests for resolving a source again when its cached playback is gone.
 *
 * @module domains/streaming/__tests__/services/source-row-recovery
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getEpisodeSourceById, getByEpisodeId, refresher } = vi.hoisted(() => ({
  getEpisodeSourceById: vi.fn(),
  getByEpisodeId: vi.fn(),
  refresher: {
    refresh: vi.fn(),
    resolveAll: vi.fn(),
    waitForPending: vi.fn(),
    wasRefreshedRecently: vi.fn(),
  },
}))
vi.mock('@streaming/repositories/episode-source', () => ({
  episodeSourceRepository: { getEpisodeSourceById },
}))
vi.mock('@streaming/repositories/episode-coordinates', () => ({
  episodeCoordinatesRepository: { getByEpisodeId },
}))
vi.mock('@streaming/services/source-refresh', () => ({
  sourceRefresher: refresher,
}))
vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { loadManifestSourceRow, loadSubRequestSourceRow } = await import(
  '@streaming/services/streaming/source-row'
)

const REF = '9.sun.sub'
const row = {
  id: REF,
  src: 'sealed',
  episodeId: 9,
  malId: 100,
  episodeNumber: 3,
}
const coordinates = { episodeId: 9, malId: 100, episodeNumber: 3 }

beforeEach(() => {
  vi.clearAllMocks()
  refresher.waitForPending.mockResolvedValue(false)
  refresher.wasRefreshedRecently.mockReturnValue(false)
  refresher.refresh.mockResolvedValue(true)
  refresher.resolveAll.mockResolvedValue(true)
  getByEpisodeId.mockResolvedValue(coordinates)
})

describe('loadManifestSourceRow on a cache miss', () => {
  it('resolves the episode again and returns the source it brings', async () => {
    getEpisodeSourceById
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(row)
    expect(await loadManifestSourceRow(REF)).toEqual(row)
    expect(getByEpisodeId).toHaveBeenCalledWith(9)
    expect(refresher.resolveAll).toHaveBeenCalledWith(coordinates)
    expect(refresher.refresh).not.toHaveBeenCalled()
  })

  it('returns undefined when the new resolve does not bring that source', async () => {
    getEpisodeSourceById.mockResolvedValue(undefined)
    expect(await loadManifestSourceRow(REF)).toBeUndefined()
    expect(refresher.resolveAll).toHaveBeenCalledTimes(1)
  })

  it('does not resolve again right after a recent attempt', async () => {
    getEpisodeSourceById.mockResolvedValue(undefined)
    refresher.wasRefreshedRecently.mockReturnValue(true)
    expect(await loadManifestSourceRow(REF)).toBeUndefined()
    expect(refresher.resolveAll).not.toHaveBeenCalled()
  })

  it('waits for a resolve already in flight instead of starting another', async () => {
    getEpisodeSourceById
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(row)
    refresher.waitForPending.mockResolvedValue(true)
    expect(await loadManifestSourceRow(REF)).toEqual(row)
    expect(refresher.refresh).not.toHaveBeenCalled()
  })

  it('returns undefined when the episode is unknown', async () => {
    getEpisodeSourceById.mockResolvedValue(undefined)
    getByEpisodeId.mockResolvedValue(undefined)
    expect(await loadManifestSourceRow(REF)).toBeUndefined()
    expect(refresher.refresh).not.toHaveBeenCalled()
  })

  it('returns undefined for a malformed ref without any lookup', async () => {
    getEpisodeSourceById.mockResolvedValue(undefined)
    expect(await loadManifestSourceRow('42')).toBeUndefined()
    expect(getByEpisodeId).not.toHaveBeenCalled()
  })
})

describe('loadSubRequestSourceRow', () => {
  it('returns the cached row without recovery', async () => {
    getEpisodeSourceById.mockResolvedValue(row)
    expect(await loadSubRequestSourceRow(REF)).toEqual(row)
    expect(refresher.refresh).not.toHaveBeenCalled()
  })

  it('recovers on a miss like the manifest does', async () => {
    getEpisodeSourceById
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(row)
    expect(await loadSubRequestSourceRow(REF)).toEqual(row)
  })
})
