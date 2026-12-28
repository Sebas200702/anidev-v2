import sharp from 'sharp'
import { describe, expect, it, vi } from 'vitest'
import { litArtwork } from '@news/services/lit-artwork'

const colors = vi.hoisted(() => ({}) as Record<string, number>)
/** Width, height and whether the stripes are mirrored. */
const shapes = vi.hoisted(() => ({}) as Record<string, number[]>)

const striped = ([width, height, isMirrored]: number[]) => {
  const pixels = Buffer.alloc(width * height * 3)
  for (let at = 0; at < pixels.length; at += 3) {
    const x = ((at / 3) % width) / width
    const step = Math.floor((isMirrored ? 1 - x : x) * 9)
    pixels.fill(step % 3 === 0 ? 230 - step * 20 : step * 25, at, at + 3)
  }
  return sharp(pixels, { raw: { width, height, channels: 3 } })
    .png()
    .toBuffer()
}

vi.mock('@media/services/get-anime-media', () => ({
  getAnimeMedia: async () => [{ id: 1, src: 'https://cdn/dark.png' }],
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: () => {} } }))
vi.mock('@media/services/fetch-image-buffer', () => ({
  fetchImageBuffer: async (url: string) => {
    if (shapes[url]) return striped(shapes[url])
    if (url === 'logo') return onWhite(0.4, [20, 20, 20])
    if (url === 'keyArt') return onWhite(0.38, [30, 60, 160])
    const level = colors[url]
    if (level === undefined) throw new Error('gone')
    const background = { r: level, g: level, b: level }
    return sharp({ create: { width: 8, height: 8, channels: 3, background } })
      .png()
      .toBuffer()
  },
}))

/** A white 160x90 picture with `dark` of it painted, grey or in colour. */
const onWhite = (dark: number, colour: number[]) => {
  const pixels = Buffer.alloc(160 * 90 * 3, 255)
  for (let at = 0; at < 160 * 90 * dark; at++) pixels.set(colour, at * 3)
  return sharp(pixels, { raw: { width: 160, height: 90, channels: 3 } })
    .png()
    .toBuffer()
}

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

describe('litArtwork on the same art', () => {
  const kept = async (...names: string[]) =>
    (
      await litArtwork(names.map((url, id) => ({ id, type: 'banner', url })))
    ).map(({ url }) => url)

  it('drops a picture that looks like an earlier one', async () => {
    shapes.left = [640, 360, 0]
    shapes.leftAgain = [320, 180, 0]
    shapes.right = [640, 360, 1]
    expect(await kept('left', 'leftAgain', 'right')).toEqual(['left', 'right'])
  })

  it('keeps one it could not read', async () => {
    expect(await kept('gone', 'goneToo')).toEqual(['gone', 'goneToo'])
  })
})

describe('litArtwork on a picture with little in it', () => {
  const kept = async (type: string, ...urls: string[]) => {
    shapes.art = [640, 360, 0]
    const images = urls.map((url, id) => ({ id, type, url }))
    return (await litArtwork(images)).map(({ url }) => url)
  }

  it('leaves out a logo on a flat colour', async () => {
    expect(await kept('banner', 'logo', 'art')).toEqual(['art'])
  })

  it('keeps coloured art on white', async () => {
    expect(await kept('banner', 'keyArt', 'art')).toEqual(['keyArt', 'art'])
  })

  it('keeps it as a poster, or when there is nothing else', async () => {
    expect(await kept('poster', 'logo', 'art')).toEqual(['logo', 'art'])
    expect(await kept('banner', 'logo')).toEqual(['logo'])
  })
})

describe('the stored file', () => {
  it('is judged instead of the address of the page', async () => {
    colors['https://cdn/dark.png'] = 4
    const images = [image(1, 'banner'), image(2, 'background', 120)]
    const lit = await litArtwork(images, { type: 'anime', id: 5 })

    expect(lit.map(({ id }) => id)).toEqual([2])
  })
})
