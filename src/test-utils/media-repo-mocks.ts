/**
 * Test helper: spy handles and `vi.mock` factories for the media repositories that
 * `resolveMediaAssets` dispatches to.
 *
 * @module test-utils/media-repo-mocks
 * @remarks
 * Build the handles inside `vi.hoisted`, then feed the factories to each `vi.mock`:
 * `const { h, factories } = await vi.hoisted(async () => (await import('@/test-utils/media-repo-mocks')).createMediaRepoKit())`.
 */
import { vi } from 'vitest'

export const createMediaRepoHandles = () => ({
  animeGet: vi.fn(),
  characterGet: vi.fn(),
  artistGet: vi.fn(),
  staffGet: vi.fn(),
  episodeGet: vi.fn(),
  musicGet: vi.fn(),
  mangaGet: vi.fn(),
  volumeGet: vi.fn(),
  resolveCoverUrl: vi.fn(),
  findFirstAnime: vi.fn(),
  getSources: vi.fn(),
})

export type MediaRepoHandles = ReturnType<typeof createMediaRepoHandles>

export const mediaRepoFactories = (h: MediaRepoHandles) => ({
  anime: () => ({
    animeMediaRepository: {
      getMediaByEntityAndType: (args: unknown) => h.animeGet(args),
    },
  }),
  artist: () => ({
    artistMediaRepository: {
      getMediaByEntityAndType: (args: unknown) => h.artistGet(args),
    },
  }),
  character: () => ({
    characterMediaRepository: {
      getMediaByEntityAndType: (args: unknown) => h.characterGet(args),
    },
  }),
  magazine: () => ({
    magazineMediaRepository: { getMediaByEntityAndType: vi.fn() },
  }),
  producer: () => ({
    producerMediaRepository: { getMediaByEntityAndType: vi.fn() },
  }),
  staff: () => ({
    staffMediaRepository: {
      getMediaByEntityAndType: (args: unknown) => h.staffGet(args),
    },
  }),
  episode: () => ({
    episodeMediaRepository: {
      getMediaByEntityAndType: (args: unknown) => h.episodeGet(args),
    },
  }),
  musicCover: () => ({
    musicCoverService: {
      resolveCoverUrl: (id: number) => h.resolveCoverUrl(id),
    },
  }),
  manga: () => ({
    mangaMediaRepository: {
      getMediaByEntityAndType: (args: unknown) => h.mangaGet(args),
      getVolumeCover: (id: number, volume: number) => h.volumeGet(id, volume),
    },
  }),
})

/** Handles plus the factories bound to them, built together for one `vi.hoisted` call. */
export const createMediaRepoKit = () => {
  const h = createMediaRepoHandles()
  return { h, factories: mediaRepoFactories(h) }
}
