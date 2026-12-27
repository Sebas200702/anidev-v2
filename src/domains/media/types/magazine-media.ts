import type { MediaAsset } from '@media/types/media-types'

/** A stored magazine file with the attribution of its licence. */
export interface MagazineMediaAsset extends MediaAsset {
  license: string | null
  licenseUrl: string | null
  author: string | null
  filePageUrl: string | null
}
