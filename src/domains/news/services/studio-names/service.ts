/**
 * The studio names of an anime without the magazines that share their ids.
 *
 * @module domains/news/services/studio-names
 * @remarks MAL numbers companies and magazines apart, `producer` holds both,
 * and the anime detail joins every title of an id (`2` is Kyoto Animation and
 * Young Animal). The studio page already tells them apart.
 */
import { logger } from '@utils/logger-util'

interface Producer {
  malId: number
  name: string
  role: string
}

/** The company name of an id, or nothing when it cannot be told. */
const companyOf = async (malId: number, names: string[]) => {
  if (names.length === 1) return names
  try {
    // Loaded on use: that service pulls the whole studio page with it.
    const { producerStudioService } = await import(
      '@producer/services/producer-studio'
    )
    const { value } = await producerStudioService.getStudioPage(malId)
    return names.filter((name) => name === value.name)
  } catch (error) {
    logger.warn({ reason: (error as Error).name }, 'Studio name not read')
    return []
  }
}

export const studioNames = async (
  producers: readonly Producer[]
): Promise<string[]> => {
  const byId = new Map<number, string[]>()
  for (const { malId, name, role } of producers) {
    if (role !== 'studio') continue
    byId.set(malId, [...(byId.get(malId) ?? []), name])
  }
  const names = await Promise.all(
    [...byId].map(([malId, titles]) => companyOf(malId, titles))
  )
  return names.flat()
}
