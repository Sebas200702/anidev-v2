/**
 * Hero image of the studio and magazine pages.
 *
 * @module domains/producer/mappers/producer-page/hero
 */
import type { EntityHeroProps } from '@components/entity-page'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

/** The work a hero falls back to: its cover and banner stand in for a logo. */
export interface HeroWork {
  malId: number
  imageUrl: string
  smallImageUrl: string
  altImageText: string
}

type HeroImage = Pick<
  EntityHeroProps,
  | 'imageUrl'
  | 'smallImageUrl'
  | 'imageAlt'
  | 'imageShape'
  | 'backdropUrl'
  | 'plate'
>

/**
 * Logo contained on a plate when the page has one; otherwise the cover of its
 * most popular work (a studio or magazine without a logo still gets an image,
 * never a broken one), and with neither a plate with its name. The backdrop is
 * the one the page service picked.
 *
 * @param input - Producer name, its logo URL (`null` without one), the top
 *   work and the backdrop URL (absent when no artwork exists)
 * @returns The image props of the hero
 */
export const buildHeroImage = ({
  name,
  logoUrl,
  topWork,
  backdropUrl,
  locale,
}: {
  locale?: Locale
  name: string
  logoUrl: string | null
  topWork: HeroWork | undefined
  backdropUrl?: string
}): HeroImage => {
  if (logoUrl) {
    return {
      imageUrl: logoUrl,
      imageAlt: translator(locale)('{name} logo', { name }),
      imageShape: 'logo-art',
      backdropUrl,
    }
  }
  // No logo is known: none is requested, a miss counts against `/media`.
  if (!topWork) return { plate: { name }, backdropUrl }
  return {
    imageUrl: topWork.imageUrl,
    smallImageUrl: topWork.smallImageUrl,
    imageAlt: topWork.altImageText,
    imageShape: 'poster',
    backdropUrl,
  }
}
