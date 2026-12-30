/**
 * Groups the chapter list by collected volume and pages it by whole volumes.
 *
 * @module domains/manga/utils/manga-chapter-volumes/util
 * @remarks
 * The list arrives newest first. Chapters without a volume are either the
 * tail not collected yet (newer than every volume) or gaps the metadata does
 * not place; each run of them is its own group.
 */
import { clientText } from '@shared/i18n/translate/client'
import { CHAPTER_PAGE_SIZE } from '@manga/utils/manga-chapter-paging'
import type { ChapterOrder, VolumedChapter, VolumeGroup } from './types'

/** Splits an oversized group so no block exceeds one page. */
const splitGroup = <T extends VolumedChapter>(
  group: VolumeGroup<T>
): VolumeGroup<T>[] => {
  const parts = Math.ceil(group.chapters.length / CHAPTER_PAGE_SIZE)
  return Array.from({ length: parts }, (_, index) => ({
    ...group,
    key: parts > 1 ? `${group.key}-${index}` : group.key,
    chapters: group.chapters.slice(
      index * CHAPTER_PAGE_SIZE,
      (index + 1) * CHAPTER_PAGE_SIZE
    ),
  }))
}

/**
 * @param chapters - Newest first
 * @returns Groups newest first
 */
export const groupChaptersByVolume = <T extends VolumedChapter>(
  chapters: readonly T[]
): VolumeGroup<T>[] => {
  const groups: VolumeGroup<T>[] = []
  const volumes = new Map<number, VolumeGroup<T>>()
  const hasVolumes = chapters.some(({ volume }) => volume != null)
  let run: VolumeGroup<T> | undefined
  for (const chapter of chapters) {
    const volume = chapter.volume ?? null
    if (volume === null) {
      if (!run) {
        const isTail = hasVolumes && volumes.size === 0
        run = {
          key: `none-${groups.length}`,
          name: isTail
            ? clientText('Not in a volume yet')
            : clientText('No volume listed'),
          chapters: [],
        }
        groups.push(run)
      }
      run.chapters.push(chapter)
      continue
    }
    run = undefined
    let group = volumes.get(volume)
    if (!group) {
      group = {
        key: `vol-${volume}`,
        name: clientText('Volume {number}', { number: volume }),
        chapters: [],
      }
      volumes.set(volume, group)
      groups.push(group)
    }
    group.chapters.push(chapter)
  }
  return groups.flatMap(splitGroup)
}

/** `Chapters 374 to 383`, or `Chapter 350.5` for a single one. */
export const describeVolumeRange = <T extends VolumedChapter>({
  chapters,
}: VolumeGroup<T>): string => {
  const numbers = chapters.map(({ number }) => number)
  const first = Math.min(...numbers)
  const last = Math.max(...numbers)
  return first === last
    ? clientText('Chapter {number}', { number: first })
    : clientText('Chapters {from} to {to}', { from: first, to: last })
}

/** Whole groups per page, closing each page once it reaches the page size. */
const toPages = <T extends VolumedChapter>(
  groups: readonly VolumeGroup<T>[]
): VolumeGroup<T>[][] => {
  const pages: VolumeGroup<T>[][] = []
  let size = CHAPTER_PAGE_SIZE
  for (const group of groups) {
    if (size >= CHAPTER_PAGE_SIZE) {
      pages.push([])
      size = 0
    }
    pages[pages.length - 1]?.push(group)
    size += group.chapters.length
  }
  return pages
}

/**
 * Pages are numbered from the newest volume in both orders; oldest-first
 * opens on the last one and reads it upwards.
 *
 * @param groups - Newest first
 * @param options - `page` from the URL (absent: the first of the order)
 */
export const paginateVolumeGroups = <T extends VolumedChapter>(
  groups: readonly VolumeGroup<T>[],
  { page, order = 'newest' }: { page?: number; order?: ChapterOrder }
): { groups: VolumeGroup<T>[]; page: number; pageCount: number } => {
  const pages = toPages(groups)
  const pageCount = Math.max(1, pages.length)
  const fallback = order === 'oldest' ? pageCount : 1
  const current = Math.min(Math.max(1, page ?? fallback), pageCount)
  const items = pages[current - 1] ?? []
  return {
    groups:
      order === 'oldest'
        ? items.toReversed().map((group) => ({
            ...group,
            chapters: group.chapters.toReversed(),
          }))
        : items,
    page: current,
    pageCount,
  }
}
