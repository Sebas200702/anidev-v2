/**
 * A near-black image must not open an article when the entry has another one.
 *
 * @module domains/news/services/lit-artwork/service
 */
import { fetchImageBuffer } from '@media/services/fetch-image-buffer'
import { sharp } from '@media/utils/sharp'
import type { NewsImage } from '@news/services/news-artwork'
import { openingOrder } from '@news/utils/pick-artwork'

/** Mean brightness, 0 to 1, below which a picture reads as black. */
const DARK = 0.12
const MAX_CHECKED = 4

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

/** The images without the dark ones that would open the article. */
export const litArtwork = async (images: NewsImage[]) => {
  const dark = new Set<number>()
  for (const { id, url } of openingOrder(images).slice(0, MAX_CHECKED)) {
    const light = await brightness(url)
    if (light === null || light >= DARK) {
      return images.filter((image) => !dark.has(image.id))
    }
    dark.add(id)
  }
  const rest = images.filter((image) => !dark.has(image.id))
  return rest.length ? rest : images
}
