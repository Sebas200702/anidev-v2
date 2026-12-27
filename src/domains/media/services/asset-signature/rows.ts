/**
 * The rows a slot's signature is made of.
 *
 * @module domains/media/services/asset-signature/rows
 */
import { MUSIC_COVER_MEDIA_TYPE } from '@media/constants'
import { resolveMediaAssets } from '@media/services/resolve-media-assets'
import { resolveMusicCover } from '@media/services/resolve-media-assets/music-cover'
import type { MediaAsset, SemanticMediaPath } from '@media/types/media-types'

/**
 * The stored rows of a slot; `undefined` for a song cover nothing has looked
 * up yet, which only a picture request may do.
 */
export const readSignatureRows = (
  params: SemanticMediaPath
): Promise<MediaAsset[] | undefined> =>
  params.entityType === 'music' && params.mediaType === MUSIC_COVER_MEDIA_TYPE
    ? resolveMusicCover(params.entityId, { isCachedOnly: true })
    : resolveMediaAssets(params)
