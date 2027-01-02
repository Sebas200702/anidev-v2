/**
 * Groups the chapter list by collected volume and pages it by chapters.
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
  return groups
}

/** `Chapters 374 to 383`, or `Chapter 350.5` for a single one. */
export const describeVolumeRange = <T extends VolumedChapter>({
  chapters,
}: Pick<VolumeGroup<T>, 'chapters'>): string => {
  const numbers = chapters.map(({ number }) => number)
  const first = Math.min(...numbers)
  const last = Math.max(...numbers)
  return first === last
    ? clientText('Chapter {number}', { number: first })
    : clientText('Chapters {from} to {to}', { from: first, to: last })
}

/**
 * Pages of exactly {@link CHAPTER_PAGE_SIZE} chapters in the chosen order. A
 * volume split between two pages keeps its key, its whole count and range.
 *
 * @param groups - Newest first
 * @param options - `page` from the URL; 1 is the start of the order
 */
export const paginateVolumeGroups = <T extends VolumedChapter>(
  groups: readonly VolumeGroup<T>[],
  {
    page,
    order = 'newest',
    size = CHAPTER_PAGE_SIZE,
  }: { page?: number; order?: ChapterOrder; size?: number }
): { groups: VolumeGroup<T>[]; page: number; pageCount: number } => {
  const ordered =
    order === 'oldest'
      ? groups.toReversed().map((group) => ({
          ...group,
          chapters: group.chapters.toReversed(),
        }))
      : groups
  const rows = ordered.flatMap((group) =>
    group.chapters.map((chapter) => ({ group, chapter }))
  )
  const pageCount = Math.max(1, Math.ceil(rows.length / size))
  const current = Math.min(Math.max(1, page ?? 1), pageCount)
  const start = (current - 1) * size
  const parts: VolumeGroup<T>[] = []
  for (const { group, chapter } of rows.slice(start, start + size)) {
    const last = parts.at(-1)
    if (last?.key === group.key) last.chapters.push(chapter)
    else parts.push({ ...group, chapters: [chapter], whole: group.chapters })
  }
  return { groups: parts, page: current, pageCount }
}
