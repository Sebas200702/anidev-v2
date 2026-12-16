/**
 * Band values of a (pHash, dHash) pair, as the `scene_frame` generated
 * columns `b0`-`b7` compute them (same math as the schema).
 *
 * @module domains/search/repositories/scene-frame/bands
 */

/** Number of bands (4 x 16-bit of pHash, then 4 x 16-bit of dHash). */
export const SCENE_BANDS = 8

/**
 * Signed 16-bit band values of unsigned 64-bit hashes: `b0`-`b3` slice the
 * pHash from the low bits, `b4`-`b7` the dHash; each is `slice - 32768`.
 */
export const sceneBandValues = (phash: bigint, dhash: bigint): number[] =>
  [phash, dhash].flatMap((h) =>
    [0n, 16n, 32n, 48n].map((s) => Number((h >> s) & 0xffffn) - 32768)
  )
