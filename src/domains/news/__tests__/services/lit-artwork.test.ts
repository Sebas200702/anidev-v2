import sharp from 'sharp'
import { describe, expect, it, vi } from 'vitest'
import { litArtwork } from '@news/services/lit-artwork'

const colors = vi.hoisted(() => ({}) as Record<string, number>)

vi.mock('@media/services/fetch-image-buffer', () => ({
  fetchImageBuffer: async (url: string) => {
    const level = colors[url]
    if (level === undefined) throw new Error('gone')
    const background = { r: level, g: level, b: level }
    return sharp({ create: { width: 8, height: 8, channels: 3, background } })
      .png()
      .toBuffer()
  },
}))

const image = (id: number, type: string, level?: number) => {
  if (level !== undefined) colors[`u${id}`] = level
  return { id, type, url: `u${id}` }
}
const ids = async (images: ReturnType<typeof image>[]) =>
  (await litArtwork(images)).map(({ id }) => id)

describe('litArtwork', () => {
  it('skips a near-black image while another one is there', async () => {
    const images = [image(1, 'banner', 4), image(2, 'background', 120)]
    expect(await ids(images)).toEqual([2])
  })

  it('keeps the only image, and one it could not read', async () => {
    expect(await ids([image(3, 'banner', 4)])).toEqual([3])
    const gone = [image(4, 'banner'), image(5, 'poster', 200)]
    expect(await ids(gone)).toEqual([4, 5])
  })
})
