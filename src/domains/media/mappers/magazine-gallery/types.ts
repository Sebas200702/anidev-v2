import type { AnimeMediaItem } from '@anime/types'
import type { MediaCredit } from '@media/types/media-types'

export type { MediaCredit }

export type MagazineMediaItem = AnimeMediaItem & { credit?: MediaCredit }
