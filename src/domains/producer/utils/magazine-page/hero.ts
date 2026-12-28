/**
 * The hero art of the magazine page.
 *
 * @module domains/producer/utils/magazine-page/hero
 */
import type { EntityHeroProps } from '@components/entity-page'
import type { MagazinePage } from '@producer/services/producer-magazine'
import { getMagazineLogo } from '@producer/utils/magazine-logo'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

type HeroArt = Pick<EntityHeroProps, 'imageUrl' | 'imageShape' | 'plate'>

/** What the hero draws without a stored logo: the bundled one, else names. */
const bundledArt = (name: string, nativeName: string | null): HeroArt => {
  const imageUrl = getMagazineLogo(name)?.src
  return imageUrl
    ? { imageUrl, imageShape: 'logo' }
    : { plate: { native: nativeName, name } }
}

/**
 * The stored logo, else the bundled one (by name), else a text plate with its
 * names, over the banner. A stored logo keeps the rest as its fallback for
 * when `/media` cannot serve it.
 */
export const buildMagazineHeroImage = (
  { name, nativeName, logoUrl, backdropUrl }: MagazinePage,
  locale?: Locale
): Pick<
  EntityHeroProps,
  | 'imageUrl'
  | 'imageAlt'
  | 'imageShape'
  | 'imageFallback'
  | 'backdropUrl'
  | 'plate'
> => {
  const bundled = bundledArt(name, nativeName)
  const art: HeroArt = logoUrl
    ? { imageUrl: logoUrl, imageShape: 'logo-art' }
    : bundled
  return {
    ...art,
    ...(art.imageUrl && {
      imageAlt: translator(locale)('{name} logo', { name }),
    }),
    ...(logoUrl && { imageFallback: bundled }),
    backdropUrl,
  }
}
