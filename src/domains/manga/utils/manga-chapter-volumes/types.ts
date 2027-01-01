/**
 * Types of the chapter volume grouping.
 *
 * @module domains/manga/utils/manga-chapter-volumes/types
 */

/** What grouping needs from a chapter. */
export interface VolumedChapter {
  number: number
  volume?: number | null
}

/** One collapsible block of the chapter list. */
export interface VolumeGroup<T extends VolumedChapter> {
  /** Unique within the list. */
  key: string
  name: string
  chapters: T[]
  /** Every chapter of the volume, on a part that holds only some. */
  whole?: T[]
}

/** Reading direction of the list (`?order=`). */
export type ChapterOrder = 'newest' | 'oldest'
