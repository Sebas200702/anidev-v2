/**
 * Next-episode queue rule (E14).
 *
 * @module domains/player/utils/next-episode/util
 * @remarks
 * When an episode starts, the episode that follows it is queued right after
 * it (`playNext`), so the compact next-episode card and the "Siguiente"
 * button play it through the queue instead of only navigating. The page knows
 * the next episode (number, title, artwork) and hands it to the dock; the
 * rule is pure so it runs without the DOM.
 */
import type { DockLinks } from '@player/utils/dock-links'
import type { EpisodeItem, MediaItem } from '@player/types'

/** Builds the queue item of the next episode of `current`'s anime. */
export const createNextEpisodeItem = (
  current: EpisodeItem,
  number: number,
  title?: string,
  imageUrl?: string
): EpisodeItem => {
  const resourceId = `episode:${current.payload.malId}:${number}`
  return {
    uid: resourceId,
    kind: 'episode',
    resourceId,
    title: title || `Episode ${number}`,
    subtitle: current.subtitle,
    artworkUrl: imageUrl || undefined,
    transition: current.transition,
    context: current.context,
    payload: { malId: current.payload.malId, episodeId: '', number },
  }
}

/** Inputs of {@link pickNextEpisodeToEnqueue}. */
export interface NextEnqueueInput {
  /** `prefs.queue.autoNext` has `episode`. */
  isEnabled: boolean
  current: MediaItem | undefined
  /** What the episode page says about the next episode. */
  links: Pick<DockLinks, 'nextNumber' | 'nextTitle' | 'nextImageUrl'>
  /** Uids in the user's queue order. */
  order: readonly string[]
  /** Anime (`malId`) of the page the next episode data comes from. */
  pageMalId?: number
}

/**
 * @returns The item to `playNext`, or `undefined` when nothing should be
 * queued: preference off, not an episode, no following episode on the page,
 * the current item belongs to another anime than the page (a queue hydrated
 * from another session), or that episode is already in the queue
 */
export const pickNextEpisodeToEnqueue = ({
  isEnabled,
  current,
  links,
  order,
  pageMalId,
}: NextEnqueueInput): EpisodeItem | undefined => {
  if (!isEnabled || current?.kind !== 'episode') return undefined
  if (pageMalId !== undefined && current.payload.malId !== pageMalId)
    return undefined
  if (links.nextNumber !== current.payload.number + 1) return undefined
  const next = createNextEpisodeItem(
    current,
    links.nextNumber,
    links.nextTitle,
    links.nextImageUrl
  )
  return order.includes(next.uid) ? undefined : next
}

/**
 * The next episode of the same anime when it waits at the head of the queue.
 *
 * @param upcoming - Items after the current one, in play order
 */
export const getQueuedNextEpisode = (
  current: EpisodeItem,
  upcoming: readonly MediaItem[]
): EpisodeItem | undefined => {
  const head = upcoming[0]
  return head?.kind === 'episode' &&
    head.payload.malId === current.payload.malId &&
    head.payload.number === current.payload.number + 1
    ? head
    : undefined
}
