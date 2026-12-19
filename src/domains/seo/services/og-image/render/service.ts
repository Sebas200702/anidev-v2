/**
 * Rasterizer of the Open Graph cards.
 *
 * @module domains/seo/services/og-image/render
 * @remarks satori lays the tree out into an SVG (text becomes paths), then
 * sharp rasterizes it. CPU bound: the caller runs it behind the optimization
 * limiter and the media miss budget. The PNG is palette-quantized
 * (dithered): ~4x smaller than truecolour with no visible banding.
 */
import satori from 'satori'
import { OG_SIZE } from '@seo/constants/og-image'
import { sharp } from '@media/utils/sharp'
import { loadOgFonts } from '@seo/services/og-image/fonts'
import { buildOgCard } from '@seo/services/og-image/template'
import type { OgCard } from '@seo/services/og-image/types'

type SatoriNode = Parameters<typeof satori>[0]

/**
 * Renders a card to PNG.
 *
 * @param card - Resolved card data
 * @returns 1200x630 PNG bytes
 */
export const renderOgImage = async (card: OgCard): Promise<Buffer> => {
  const svg = await satori(buildOgCard(card) as unknown as SatoriNode, {
    ...OG_SIZE,
    fonts: loadOgFonts(),
  })
  return sharp(Buffer.from(svg), { density: 72 })
    .resize(OG_SIZE.width, OG_SIZE.height)
    .png({ compressionLevel: 9, palette: true, quality: 90, effort: 7 })
    .toBuffer()
}
