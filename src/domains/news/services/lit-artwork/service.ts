/**
 * A near-black image must not open an article when the entry has another one,
 * the same art never shows twice, and a bare logo is no picture.
 *
 * @module domains/news/services/lit-artwork/service
 */
import { fetchImageBuffer } from '@media/services/fetch-image-buffer'
import { sharp } from '@media/utils/sharp'
import type { NewsImage } from '@news/services/news-artwork'
import { isBlank } from './blank'
import { type Ref, storedFiles } from './files'
import { openingOrder } from '@news/utils/pick-artwork'

/** Mean brightness, 0 to 1, below which a picture reads as black. */
const DARK = 0.12
const MAX_CHECKED = 4

type Shape = { bits: boolean[]; isBlank: boolean }
type FileOf = (image: NewsImage) => string

/** `null` when the image could not be read: it is not judged. */
const brightness = async (url: string): Promise<number | null> => {
  try {
    const { channels } = await sharp(await fetchImageBuffer(url))
      .resize({ width: 64, withoutEnlargement: true })
      .flatten({ background: '#000' })
      .greyscale()
      .stats()
    return channels[0].mean / 255
  } catch {
    return null
  }
}

const MAX_COMPARED = 8
/** Differing bits, of 64, up to which two pictures are the same art. */
const SAME_BITS = 10

/**
 * Which of each pair of neighbours is lighter, over the 16:9 crop the article
 * shows: the same art under another size or source gives nearly the same bits.
 *
 * @returns `null` when the image could not be read: it is not judged
 */
const shape = async (url: string): Promise<Shape | null> => {
  try {
    const crop = await sharp(await fetchImageBuffer(url))
      .resize({ width: 160, height: 90, fit: 'cover' })
      .flatten({ background: '#000' })
      .png()
      .toBuffer()
    const colours = await sharp(crop).removeAlpha().raw().toBuffer()
    const pixels = await sharp(crop)
      .greyscale()
      .resize({ width: 9, height: 8, fit: 'fill' })
      .raw()
      .toBuffer()
    const bits = Array.from(
      { length: 64 },
      (_, at) => pixels[at + (at >> 3)] > pixels[at + (at >> 3) + 1]
    )
    return { bits, isBlank: isBlank(colours) }
  } catch {
    return null
  }
}

const isAlike = (a: boolean[], b: boolean[]) =>
  a.filter((bit, at) => bit !== b[at]).length <= SAME_BITS

/** A logo of the title may be a poster's job, never a picture of the text. */
const WIDE = new Set(['banner', 'background', 'screenshot', 'image'])

const distinct = async (images: NewsImage[], fileOf: FileOf) => {
  const sorted = openingOrder(images)
  const shapes = await Promise.all(
    sorted.slice(0, MAX_COMPARED).map((image) => shape(fileOf(image)))
  )
  const unlike = sorted.flatMap((image, at) => {
    const mine = shapes[at]
    const isRepeat =
      mine &&
      shapes
        .slice(0, at)
        .some((other) => other && isAlike(mine.bits, other.bits))
    return isRepeat ? [] : [{ image, isBlank: !!mine?.isBlank }]
  })
  const full = unlike.filter((u) => !u.isBlank || !WIDE.has(u.image.type))
  return (full.length ? full : unlike).map(({ image }) => image)
}

const withoutDark = async (images: NewsImage[], fileOf: FileOf) => {
  const dark = new Set<number>()
  for (const image of openingOrder(images).slice(0, MAX_CHECKED)) {
    const light = await brightness(fileOf(image))
    if (light === null || light >= DARK) {
      return images.filter((image) => !dark.has(image.id))
    }
    dark.add(image.id)
  }
  const rest = images.filter((image) => !dark.has(image.id))
  return rest.length ? rest : images
}

/**
 * @param entry - Whose images these are, to read the stored files
 * @returns Them in opening order, without the dark ones that would open the
 * article and those that look like an earlier one
 */
export const litArtwork = async (images: NewsImage[], entry?: Ref) => {
  const stored = await storedFiles(entry, images)
  const fileOf: FileOf = ({ id, url }) => stored.get(id) ?? url
  return distinct(await withoutDark(images, fileOf), fileOf)
}
