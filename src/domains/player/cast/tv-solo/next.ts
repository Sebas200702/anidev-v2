/**
 * What follows on the TV, for its "Up next" card.
 *
 * @module domains/player/cast/tv-solo/next
 */
import type { TvQueue, TvQueueItem } from '@player/cast/protocol'
import { shouldAskStillThere } from '@player/utils/episode-chain'
import type { TvNext } from './types'

/** @returns `undefined` at the end of a queue that does not repeat */
export const placeAfter = (queue: TvQueue | undefined, index: number) => {
  const count = queue?.items.length ?? 0
  if (index + 1 < count) return index + 1
  return queue?.isLoop && count > 0 ? 0 : undefined
}

/** @param chain - Episodes played in a row, `playing` included */
export const describeNext = (
  { media, title, subtitle, artworkUrl, ask: standing }: TvQueueItem,
  playing: TvQueueItem | undefined,
  chain: number,
  stillAfter: number
): TvNext => {
  const isStill =
    playing?.media.kind === 'episode' && shouldAskStillThere(chain, stillAfter)
  const ask = standing ?? (isStill ? 'still' : undefined)
  const named = [subtitle, title].filter(Boolean).join(' · ').slice(0, 200)
  return {
    number: media.kind === 'episode' ? media.number : undefined,
    title: media.kind === 'episode' ? title : named,
    artworkUrl,
    detail: { line: subtitle },
    ...(ask && { ask }),
  }
}
