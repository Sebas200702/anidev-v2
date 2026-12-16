/**
 * Mixed-size layout for a run of portrait tiles.
 *
 * @module domains/anime/components/anime-media-gallery/mosaic
 * @remarks
 * A work with dozens of covers would otherwise be a plain grid. Each band is
 * one `big` tile (2×4) beside four `tall` ones, the big one switching sides,
 * so every band fills 4 columns × 4 rows (and whole rows at 2 columns).
 */
import type { BentoTile } from './types'

const BAND_SIZE = 5
const COLUMNS = 4

/**
 * Bands to build out of `count` tiles: the most that leave full rows of four,
 * else as many as fit.
 */
const countBands = (count: number): number => {
  const most = Math.floor(count / BAND_SIZE)
  for (let bands = most; bands >= 0; bands -= 1) {
    if ((count - bands * BAND_SIZE) % COLUMNS === 0) return bands
  }
  return most
}

/**
 * Splits portrait tiles into bands, keeping their order.
 *
 * @param tiles - `tall` tiles
 * @returns The bands, then one last group with the tiles left `tall`
 */
export const buildMosaic = (tiles: BentoTile[]): BentoTile[][] => {
  const bands = Array.from({ length: countBands(tiles.length) }, (_, band) => {
    // First tile of the band on the left, third on the right.
    const big = band % 2 === 0 ? 0 : 2
    return tiles
      .slice(band * BAND_SIZE, (band + 1) * BAND_SIZE)
      .map((tile, index) =>
        index === big ? { ...tile, shape: 'big' as const } : tile
      )
  })
  return [...bands, tiles.slice(bands.length * BAND_SIZE)]
}
