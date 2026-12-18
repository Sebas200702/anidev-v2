/**
 * Unit tests for {@link measureLogoLightness}.
 *
 * @module domains/media/__tests__/utils/logo-lightness
 * @remarks Builds tiny solid PNGs with sharp so the real pixel pipeline runs.
 */
import { describe, expect, it } from 'vitest'
import sharp from 'sharp'
import { measureLogoLightness } from '@media/utils/logo-lightness'

const solidPng = (r: number, g: number, b: number, alpha: number) =>
  sharp({
    create: {
      width: 8,
      height: 8,
      channels: 4,
      background: { r, g, b, alpha },
    },
  })
    .png()
    .toBuffer()

describe('measureLogoLightness', () => {
  it('reads an opaque white logo as fully light', async () => {
    const lightness = await measureLogoLightness(
      await solidPng(255, 255, 255, 1)
    )
    expect(lightness).toBeCloseTo(1, 2)
  })

  it('reads an opaque black logo as fully dark', async () => {
    const lightness = await measureLogoLightness(await solidPng(0, 0, 0, 1))
    expect(lightness).toBeCloseTo(0, 2)
  })

  it('ignores transparent pixels and returns null when nothing is visible', async () => {
    const lightness = await measureLogoLightness(
      await solidPng(255, 255, 255, 0)
    )
    expect(lightness).toBeNull()
  })
})
