/**
 * Public exports for the chapter volume grouping unit.
 *
 * @module domains/manga/utils/manga-chapter-volumes
 */
export {
  describeVolumeRange,
  groupChaptersByVolume,
  paginateVolumeGroups,
} from './util'
export type { ChapterOrder, VolumedChapter, VolumeGroup } from './types'
