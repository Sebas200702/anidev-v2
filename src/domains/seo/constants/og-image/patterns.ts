/**
 * Patterns the entity pages draw in CSS, as SVG for the cards.
 *
 * @module domains/seo/constants/og-image/patterns
 * @remarks Satori draws gradients but not masked repeating gradients, so the
 * banner hatch of `EntityHero` (no banner art) is an SVG: 1px `brand-400`
 * lines at 9 % every 15px on a 135° diagonal, faded towards the bottom right
 * (`mask-[linear-gradient(to_bottom_right,black,transparent_75%)]`).
 */
import { OG_LAYOUT, OG_SIZE } from './tokens'

const toDataUri = (svg: string): string =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

/** Height of the banner area under the header. */
export const OG_BANNER_HEIGHT = OG_LAYOUT.bannerBottom - OG_LAYOUT.headerHeight

const hatch = (width: number, height: number): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><pattern id="h" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect x="14" width="1" height="15" fill="#7ba9ff" fill-opacity="0.09"/></pattern><linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="white"/><stop offset="0.75" stop-color="white" stop-opacity="0"/></linearGradient><mask id="m"><rect width="${width}" height="${height}" fill="url(#f)"/></mask></defs><rect width="${width}" height="${height}" fill="url(#h)" mask="url(#m)"/></svg>`

/** Banner hatch of an entity without banner art, full card width. */
export const OG_BANNER_HATCH_DATA_URI = toDataUri(
  hatch(OG_SIZE.width, OG_BANNER_HEIGHT)
)
