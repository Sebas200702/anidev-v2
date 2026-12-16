/**
 * Circular avatars through the media pipeline.
 *
 * @module domains/seo/services/og-image/poster/avatars
 * @remarks Same-origin `/media` only, loaded in parallel under a hard
 * timeout so a slow upstream cannot stretch a render past ~1.5 s.
 */
import { sharp } from '@media/utils/sharp'
import { OG_AVATAR_SIZE } from '../template/extras'
import { optimizeSemantic, toSemanticPath } from './source'

const TIMEOUT_MS = 1200

const withTimeout = <T>(task: Promise<T>): Promise<T | null> =>
  Promise.race([
    task,
    new Promise<null>((resolve) => setTimeout(resolve, TIMEOUT_MS, null)),
  ])

const loadOne = async (url: string): Promise<string | null> => {
  const parsed = toSemanticPath(url)
  const media = parsed ? await optimizeSemantic(parsed, 240) : null
  if (!media) return null
  const bytes = await sharp(media.buffer)
    .resize(OG_AVATAR_SIZE, OG_AVATAR_SIZE, {
      fit: 'cover',
      position: 'attention',
    })
    .jpeg({ quality: 85 })
    .toBuffer()
  return `data:image/jpeg;base64,${bytes.toString('base64')}`
}

/**
 * Loads avatars as square JPEG data URIs.
 *
 * @param list - `/media/...` URLs, in display order
 * @returns The ones that loaded, in order (placeholders and failures drop)
 */
export const loadOgAvatars = async (
  list: readonly string[]
): Promise<string[]> => {
  const settled = await Promise.all(
    list.map((url) => withTimeout(loadOne(url).catch(() => null)))
  )
  return settled.filter((image): image is string => image !== null)
}
