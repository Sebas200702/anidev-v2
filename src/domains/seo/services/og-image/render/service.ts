/**
 * Rasterizer of the Open Graph cards.
 *
 * @module domains/seo/services/og-image/render
 * @remarks satori lays the tree out into an SVG (text becomes paths), then
 * sharp rasterizes it. CPU bound: the caller runs it behind the optimization
 * limiter and the media miss budget.
 */
import satori from 'satori'
import { OG_SIZE } from '@seo/constants/og-image'
import { sharp } from '@media/utils/sharp'
import { loadOgFonts } from '../fonts'
import { warmBackdrop } from '../template/backdrop'
import { buildOgCard } from '../template'
import type { OgCard } from '../types'

type SatoriNode = Parameters<typeof satori>[0]

/**
 * Renders a card to PNG.
 *
 * @param card - Resolved card data
 * @returns 1200x630 PNG bytes
 */
export const renderOgImage = async (card: OgCard): Promise<Buffer> => {
  await warmBackdrop()
  const svg = await satori(buildOgCard(card) as unknown as SatoriNode, {
    ...OG_SIZE,
    fonts: loadOgFonts(),
  })
  return sharp(Buffer.from(svg), { density: 72 })
    .resize(OG_SIZE.width, OG_SIZE.height)
    .png({ compressionLevel: 9 })
    .toBuffer()
}
