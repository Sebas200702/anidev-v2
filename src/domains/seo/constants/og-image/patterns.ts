/**
 * Patterns of the editorial surfaces, as SVG for the cards.
 *
 * @module domains/seo/constants/og-image/patterns
 * @remarks Satori draws gradients but not repeating ones, so the hero hatch
 * of the pages (1px `brand-400` lines at 9 % every 15px on a 45° diagonal)
 * is an SVG covering the whole card.
 */
import { OG_SIZE } from './tokens'

const toDataUri = (svg: string): string =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

const hatch = (width: number, height: number): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><pattern id="h" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect x="14" width="1" height="15" fill="#7ba9ff" fill-opacity="0.09"/></pattern></defs><rect width="${width}" height="${height}" fill="url(#h)"/></svg>`

/** Diagonal hatch over the whole card. */
export const OG_HATCH_DATA_URI = toDataUri(hatch(OG_SIZE.width, OG_SIZE.height))
