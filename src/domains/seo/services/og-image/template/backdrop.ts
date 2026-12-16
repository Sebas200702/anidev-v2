/**
 * The backdrop illustration, rasterized once per process.
 *
 * @module domains/seo/services/og-image/template/backdrop
 * @remarks The SVG holds ~1,500 halftone dots and speed lines. Embedding it
 * as SVG would make every render re-rasterize it, so the first render turns
 * it into a PNG data URI that all later cards reuse.
 */
import { OG_BACKDROP_DATA_URI, OG_BACKDROP_SVG } from '@seo/constants/og-image'
import { sharp } from '@media/utils/sharp'

let uri: string = OG_BACKDROP_DATA_URI
let pending: Promise<void> | undefined

/** Current backdrop data URI (SVG until {@link warmBackdrop} resolves). */
export const getBackdropUri = (): string => uri

/** Rasterizes the backdrop once; later calls reuse the result. */
export const warmBackdrop = (): Promise<void> => {
  pending ??= sharp(Buffer.from(OG_BACKDROP_SVG))
    .png({ compressionLevel: 6 })
    .toBuffer()
    .then((png) => {
      uri = `data:image/png;base64,${png.toString('base64')}`
    })
    .catch(() => undefined)
  return pending
}
