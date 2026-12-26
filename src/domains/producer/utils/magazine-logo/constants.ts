/**
 * Own logos of the most read magazines, keyed by the stored magazine name.
 *
 * @module domains/producer/utils/magazine-logo/constants
 * @remarks
 * Keyed by name, never by MyAnimeList id: an id can also belong to an anime
 * studio (`4` = Bones and Afternoon). Files live in `public/magazines`; their
 * sources and licence status are in `public/magazines/SOURCES.md`.
 */

/**
 * How a logo that is dark by design stays readable on the dark UI: `invert`
 * draws a monochrome mark in white, `plate` puts a coloured one on a light
 * surface.
 */
export type MagazineLogoTreatment = 'invert' | 'plate'

/** A magazine's own logo and its intrinsic size. */
export interface MagazineLogo {
  src: string
  width: number
  height: number
  treatment?: MagazineLogoTreatment
}

const logo = (
  file: string,
  width: number,
  height: number,
  treatment?: MagazineLogoTreatment
): MagazineLogo => ({
  src: `/magazines/${file}`,
  width,
  height,
  ...(treatment && { treatment }),
})

/** Logo per magazine name, as stored in `manga.serialization`. */
export const MAGAZINE_LOGOS: Readonly<Record<string, MagazineLogo>> = {
  'Shounen Jump (Weekly)': logo('shounen-jump-weekly.svg', 903, 368),
  'Naver Webtoon': logo('naver-webtoon.png', 316, 316),
  KakaoPage: logo('kakaopage.png', 240, 240),
  'Shounen Jump+': logo('shounen-jump-plus.png', 452, 133),
  'Young Jump': logo('young-jump.png', 160, 66),
  'Shounen Magazine (Weekly)': logo('shounen-magazine-weekly.svg', 170, 60),
  Afternoon: logo('afternoon.png', 628, 250),
  'Big Comic Spirits': logo('big-comic-spirits.png', 232, 60),
  'Shounen Sunday': logo('shounen-sunday.png', 482, 207),
  'Bessatsu Shounen Magazine': logo('bessatsu-shounen-magazine.svg', 170, 65),
  'Lezhin Comics Webtoon': logo('lezhin-comics.svg', 48, 48),
  'Ultra Jump': logo('ultra-jump.png', 208, 67),
  'Comic Yuri Hime': logo('comic-yuri-hime.png', 206, 98, 'plate'),
  'Young Magazine (Weekly)': logo('young-magazine-weekly.png', 400, 140),
  'Shounen Gangan': logo('shounen-gangan.png', 257, 71, 'plate'),
  'Shounen Champion (Weekly)': logo('shounen-champion-weekly.png', 480, 176),
  'Gangan Joker': logo('gangan-joker.png', 500, 207, 'invert'),
  'good! Afternoon': logo('good-afternoon.png', 400, 140, 'invert'),
  'Shounen Ace': logo('shounen-ace.png', 320, 90),
}

/** Classes of the `<img>` of a treated logo on a landing card. */
export const MAGAZINE_LOGO_CARD_CLASS: Record<MagazineLogoTreatment, string> = {
  invert: 'brightness-0 invert',
  plate: 'bg-neutral-100 rounded-editorial p-1',
}

/**
 * Classes of a wrapper of the entity hero, reaching its logo from outside. They
 * match the logo by its `src`: the hero's banner is an image too.
 */
export const MAGAZINE_LOGO_HERO_CLASS: Record<MagazineLogoTreatment, string> = {
  invert:
    "[&_img[src^='/magazines/']]:brightness-0 [&_img[src^='/magazines/']]:invert",
  plate: "[&_figure:has(>img[src^='/magazines/'])]:bg-neutral-100",
}
