/**
 * Loaders of the studio and magazine cards.
 *
 * @module domains/seo/services/og-image/loaders/producer
 * @remarks Kicker, subtitle, stat box, image and banner come from the page's
 * own hero builders: the logo on its plate (or the top work's cover) over
 * the top work's banner.
 */
import { producerMagazineService } from '@producer/services/producer-magazine'
import { producerStudioService } from '@producer/services/producer-studio'
import {
  buildMagazineHeroImage,
  buildMagazineStat,
  buildMagazineSubtitle,
} from '@producer/utils/magazine-page/helpers'
import {
  buildStudioHeroImage,
  buildStudioKicker,
  buildStudioStat,
  buildStudioSubtitle,
} from '@producer/utils/studio-page/helpers'
import type { OgShape } from '../types'
import { cleanFacts, countFact, establishedFact, orNotFound } from './helpers'
import type { OgSource } from './types'

type HeroImage = ReturnType<typeof buildStudioHeroImage>

const heroImage = (
  image: HeroImage,
  fallback: string | null
): Pick<OgSource, 'posterUrl' | 'backdropUrl' | 'shape'> => ({
  posterUrl: image.imageUrl ?? fallback,
  backdropUrl: image.backdropUrl ?? null,
  shape: (image.imageShape === 'poster' ? 'poster' : 'logo') as OgShape,
})

/** Studio card data. */
export const loadStudioSource = async (id: number): Promise<OgSource> => {
  const { value: studio } = await orNotFound(() =>
    producerStudioService.getStudioPage(id)
  )
  const { anime, avgScore } = studio.summary
  return {
    title: studio.name,
    kicker: buildStudioKicker(studio),
    subtitle: buildStudioSubtitle(studio) || undefined,
    facts: cleanFacts([
      countFact(anime, 'anime', 'anime'),
      avgScore ? `Avg score ${avgScore.toFixed(2)}` : undefined,
      establishedFact(studio.established),
    ]),
    stat: buildStudioStat(studio),
    stats: { anime },
    ...heroImage(
      buildStudioHeroImage({ ...studio, popular: studio.popular ?? [] }),
      studio.logoUrl
    ),
  }
}

/** Magazine card data. */
export const loadMagazineSource = async (id: number): Promise<OgSource> => {
  const { value: magazine } = await orNotFound(() =>
    producerMagazineService.getMagazinePage(id)
  )
  return {
    title: magazine.name,
    kicker: 'Magazine · Manga serialization',
    subtitle: buildMagazineSubtitle(magazine) || undefined,
    facts: cleanFacts([
      countFact(magazine.series, 'series', 'series'),
      establishedFact(magazine.established),
    ]),
    stat: buildMagazineStat(magazine),
    stats: { series: magazine.series },
    ...heroImage(
      buildMagazineHeroImage({ ...magazine, popular: magazine.popular ?? [] }),
      magazine.logoUrl
    ),
  }
}
