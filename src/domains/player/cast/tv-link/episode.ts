/**
 * Keeps the TV's episode facts: the basics first, then the catalog, and what
 * follows whenever the queue or the preferences change it.
 *
 * @module domains/player/cast/tv-link/episode
 */
import type { SenderDraft, TvEpisode } from '@player/cast/protocol'
import { basicTvEpisode, loadTvEpisode } from '@player/cast/tv-facts'
import { episodeKey } from '@player/cast/tv-screen'
import type { ReceiverMedia } from '@player/cast/types'
import type { TvLinkDeps } from './types'

export const createEpisodeFeed = (
  send: (draft: SenderDraft) => Promise<boolean>,
  deps: TvLinkDeps
) => {
  /** Counts loads: facts of a replaced episode are not sent. */
  let loads = 0
  /** Episode the TV already describes, so a reload keeps its full facts. */
  let described: string | undefined
  let current: TvEpisode | undefined
  let next = ''
  const show = (episode: TvEpisode) => {
    current = episode
    next = JSON.stringify(episode.next)
    void send({ type: 'episode', episode })
  }
  return {
    /** The TV already describes this episode: a load of it is a reload. */
    isShown: (media: ReceiverMedia) => {
      const basic = basicTvEpisode(media, deps.context())
      return !!basic && episodeKey(basic) === described
    },
    feed(media: ReceiverMedia) {
      loads += 1
      const mine = loads
      const context = deps.context()
      const basic = basicTvEpisode(media, context)
      current = undefined
      if (!basic) return
      if (episodeKey(basic) !== described) show(basic)
      current ??= basic
      described = episodeKey(basic)
      void loadTvEpisode(media, context).then((episode) => {
        if (episode && mine === loads)
          show({ ...episode, next: deps.context().next })
      })
    },
    refresh() {
      const following = deps.context().next
      if (current && JSON.stringify(following) !== next)
        show({ ...current, next: following })
    },
  }
}
