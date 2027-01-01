/**
 * Volumes of chapters of different works, in one read.
 *
 * @module domains/manga/services/manga-chapters/volumes
 */
import { mangaCatalogRepository } from '@manga/repositories/manga-catalog'
import { createVolumeResolver } from '@manga/utils/manga-volume-inference'

/**
 * @param chapters - Chapter numbers with their work
 * @returns The volume of each one, in the same order; `null` when in none yet
 * @throws {InfraError} On database failure
 */
export const resolveVolumes = async (
  chapters: readonly { malId: number; number: number | null }[]
): Promise<(number | null)[]> => {
  const ids = [...new Set(chapters.map(({ malId }) => malId))]
  const rows = Map.groupBy(
    await mangaCatalogRepository.getChapterVolumes(ids),
    ({ mangaId }) => mangaId
  )
  const resolvers = new Map(
    ids.map((id) => [id, createVolumeResolver(rows.get(id) ?? [])])
  )
  return chapters.map(({ malId, number }) =>
    number === null ? null : (resolvers.get(malId)?.(number) ?? null)
  )
}
