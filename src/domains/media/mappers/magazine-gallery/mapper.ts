/**
 * Gallery of a magazine's logos, each with the credit its licence asks for.
 *
 * @module domains/media/mappers/magazine-gallery/mapper
 */
import { mapEntityGallery } from '@media/mappers/entity-gallery'
import type { MagazineMediaAsset } from '@media/types/magazine-media'
import type { MagazineMediaItem } from './types'

export const mapMagazineGallery = (
  magazineId: number,
  assets: MagazineMediaAsset[]
): MagazineMediaItem[] => mapEntityGallery('magazine', magazineId, assets)
