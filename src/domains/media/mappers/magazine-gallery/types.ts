import type { AnimeMediaItem } from '@anime/types'

/** Attribution a licence asks a page to show next to the image. */
export interface MediaCredit {
  author: string | null
  license: string
  licenseUrl: string | null
  /** Page that describes the file. */
  fileUrl: string | null
}

export type MagazineMediaItem = AnimeMediaItem & { credit?: MediaCredit }
