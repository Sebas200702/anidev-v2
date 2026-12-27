/**
 * Hero image of the studio and magazine pages.
 *
 * @module domains/producer/mappers/producer-page/hero
 */
import type { EntityHeroProps } from '@components/entity-page'
import { buildMediaUrl } from '@media/mappers/media-url'

/** The work a hero falls back to: its cover and banner stand in for a logo. */
export interface HeroWork {
  malId: number
  imageUrl: string
  smallImageUrl: string
  altImageText: string
}

type HeroImage = Pick<
  EntityHeroProps,
  'imageUrl' | 'smallImageUrl' | 'imageAlt' | 'imageShape' | 'backdropUrl'
>

/**
 * Logo contained on a plate when the page has one; otherwise the cover of its
 * most popular work (a studio or magazine without a logo still gets an image,
 * never a broken one). The backdrop is the one the page service picked.
 *
 * @param input - Producer id and name, its logo URL (`null` without one), the
 *   top work and the backdrop URL (absent when no artwork exists)
 * @returns The image props of the hero; with neither logo nor work, the logo
 *   URL anyway, which the picture draws as the studio placeholder plate
 */
export const buildHeroImage = ({
  malId,
  name,
  logoUrl,
  topWork,
  backdropUrl,
}: {
  malId: number
  name: string
  logoUrl: string | null
  topWork: HeroWork | undefined
  backdropUrl?: string
}): HeroImage => {
  if (logoUrl || !topWork) {
    return {
      imageUrl:
        logoUrl ??
        buildMediaUrl({ entity: 'studio', type: 'logo', entity_id: malId }),
      imageAlt: `${name} logo`,
      imageShape: logoUrl ? 'logo-art' : 'logo',
      backdropUrl,
    }
  }
  return {
    imageUrl: topWork.imageUrl,
    smallImageUrl: topWork.smallImageUrl,
    imageAlt: topWork.altImageText,
    imageShape: 'poster',
    backdropUrl,
  }
}
