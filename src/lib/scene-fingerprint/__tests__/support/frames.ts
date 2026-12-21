/**
 * Deterministic synthetic 320x180 RGB24 frames for the descriptor tests.
 *
 * @module lib/scene-fingerprint/__tests__/support/frames
 */
export const W = 320
export const H = 180

type Pixel = (x: number, y: number) => [number, number, number]

const make = (pixel: Pixel): Uint8Array => {
  const data = new Uint8Array(W * H * 3)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) data.set(pixel(x, y), (y * W + x) * 3)
  return data
}

/** Smooth ramps plus a texture term. */
export const gradientFrame = (): Uint8Array =>
  make((x, y) => [
    Math.floor((x * 255) / (W - 1)),
    Math.floor((y * 255) / (H - 1)),
    (x * 7 + y * 13) % 256,
  ])

/** 8x4 flat color blocks. */
export const blocksFrame = (): Uint8Array =>
  make((x, y) => {
    const v = (Math.floor(x / 40) * 31 + Math.floor(y / 45) * 57) % 256
    return [v, (v * 3) % 256, 255 - v]
  })

/** One flat color over the whole frame. */
export const solidFrame = (rgb: [number, number, number]): Uint8Array =>
  make(() => rgb)

/**
 * Vectors produced by running the original `trace.moe-id` (soruly, MIT)
 * `ColorLayout.extract` on {@link gradientFrame} and {@link blocksFrame}.
 */
export const REFERENCE = {
  gradient: [
    30, 7, 3, 16, 16, 16, 15, 15, 16, 14, 16, 16, 16, 16, 16, 15, 16, 16, 16,
    16, 15, 32, 25, 29, 15, 16, 16, 31, 0, 30, 16, 16, 16,
  ],
  blocks: [
    25, 10, 15, 13, 13, 14, 14, 14, 14, 16, 16, 15, 15, 17, 13, 13, 15, 14, 16,
    16, 15, 40, 24, 17, 22, 30, 23, 35, 19, 15, 15, 2, 12,
  ],
  /** Original weighted MPEG-7 `ColorLayout.distance(gradient, blocks)`. */
  mpeg7Distance: 82.10124283708656,
}
