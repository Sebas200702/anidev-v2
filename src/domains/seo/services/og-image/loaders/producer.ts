/**
 * Loaders of the studio and magazine cards.
 *
 * @module domains/seo/services/og-image/loaders/producer
 */
import { producerMagazineService } from '@producer/services/producer-magazine'
import { producerStudioService } from '@producer/services/producer-studio'
import { cleanFacts, countFact, establishedFact, orNotFound } from './helpers'
import type { OgSource } from './types'

/** Studio card data (logo on a raised panel). */
export const loadStudioSource = async (id: number): Promise<OgSource> => {
  const { value: studio } = await orNotFound(() =>
    producerStudioService.getStudioPage(id)
  )
  const { anime, avgScore } = studio.summary
  return {
    title: studio.name,
    facts: cleanFacts([
      countFact(anime, 'anime', 'anime'),
      avgScore ? `Avg score ${avgScore.toFixed(2)}` : undefined,
      establishedFact(studio.established),
    ]),
    posterUrl: studio.logoUrl,
    stats: { anime },
    shape: 'logo',
  }
}

/** Magazine card data (logo on a raised panel). */
export const loadMagazineSource = async (id: number): Promise<OgSource> => {
  const { value: magazine } = await orNotFound(() =>
    producerMagazineService.getMagazinePage(id)
  )
  return {
    title: magazine.name,
    facts: cleanFacts([
      countFact(magazine.series, 'series', 'series'),
      establishedFact(magazine.established),
    ]),
    posterUrl: magazine.logoUrl,
    stats: { series: magazine.series },
    shape: 'logo',
  }
}
