/**
 * Queues what follows on the page: the next episodes or chapters of its dock.
 *
 * @module domains/player/components/MediaShell/use-page-enqueue
 * @remarks A room's dock adds nothing: its queue belongs to everybody.
 */
import type { readDockLinks } from '@player/utils/dock-links'
import { readChapterSeed } from '@player/utils/next-chapter'
import { readUpcomingEpisodes } from '@player/utils/next-episode'
import { useMemo } from 'react'
import type { DockRefs } from './dock-scan'
import { useNextChapterEnqueue } from './use-next-chapter-enqueue'
import { useNextEpisodeEnqueue } from './use-next-enqueue'

export function usePageEnqueue(
  dock: DockRefs,
  links: ReturnType<typeof readDockLinks>,
  isEpisodeOn: boolean
): void {
  const { item, element, isRoom } = dock
  useNextEpisodeEnqueue(
    links,
    isEpisodeOn && !isRoom,
    item?.kind === 'episode' ? item.payload.malId : undefined,
    readUpcomingEpisodes(element?.dataset)
  )
  const upcomingRaw = element?.dataset.upcoming
  // biome-ignore lint/correctness/useExhaustiveDependencies: the raw attribute is the stable key of the seed
  const seedChapters = useMemo(
    () => readChapterSeed(element?.dataset, item),
    [upcomingRaw, item]
  )
  useNextChapterEnqueue(
    item?.kind === 'manga' && !isRoom ? item.payload.mangaId : undefined,
    seedChapters
  )
}
