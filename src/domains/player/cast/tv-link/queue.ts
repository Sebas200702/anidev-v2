/**
 * The queue of this page, for the TV to go on once the page is gone.
 *
 * @module domains/player/cast/tv-link/queue
 */
import type { TvQueue, TvQueueItem } from '@player/cast/protocol'
import { musicSessionStore } from '@player/engines/audio/session'
import { episodeLanguageTag } from '@player/engines/episode/language-choice'
import { preferredLanguages } from '@player/engines/episode/languages/options'
import { episodeSessionStore } from '@player/engines/episode/session'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem, QueueState } from '@player/types'
import { enterEpisode } from '@player/utils/episode-chain'
import { standingAsk } from './up-next'

/** The channel carries 64 KB; this many items stay well under it. */
const MAX_ITEMS = 50

const cut = (text: string | undefined, length = 200) => text?.slice(0, length)
/** A data or a very long signed picture is not worth its place. */
const picture = (url: string | undefined) =>
  url && url.length <= 500 && /^(https:\/\/|\/(?!\/))/.test(url)
    ? url
    : undefined

/** What the TV needs to open the item; it has no reader and no YouTube. */
const mediaOf = (item: MediaItem): TvQueueItem['media'] | undefined => {
  if (item.kind === 'episode') {
    const { malId, number } = item.payload
    return { kind: 'episode', malId, number }
  }
  if (item.kind !== 'music') return undefined
  const { mode, resolution, animeTitle, themeLabel, ...ids } = item.payload
  return {
    kind: 'music',
    ...ids,
    resolution,
    animeTitle: cut(animeTitle),
    themeLabel: cut(themeLabel),
    isVideo: mode === 'video',
  }
}

/** Places in the play order, from the one playing on. */
const placesOf = ({ playOrder, cursor, repeat }: QueueState): number[] => {
  const places = playOrder.map((_, index) => index)
  if (repeat === 'one') return [cursor]
  const ahead = places.slice(cursor)
  return repeat === 'all' ? [...ahead, ...places.slice(0, cursor)] : ahead
}

const itemsOf = (queue: QueueState): TvQueueItem[] => {
  const { prefs } = playerStore.getState()
  const at = (place: number) => queue.items[queue.playOrder[place] ?? '']
  const items = placesOf(queue).flatMap((place) => {
    const item = at(place)
    const media = item && mediaOf(item)
    if (!item || !media) return []
    const before = at(place - 1)
    const ask =
      before && standingAsk(before, { ...queue, cursor: place - 1 }, prefs)
    return {
      uid: item.uid,
      title: item.title.slice(0, 200),
      subtitle: cut(item.subtitle),
      artworkUrl: picture(item.artworkUrl),
      ask,
      media,
    }
  })
  return items.slice(0, MAX_ITEMS)
}

/** The option playing; a song has none, and the preferences decide. */
const choiceOf = (isEpisode: boolean): TvQueue['choice'] => {
  const { selectedKey, isSubtitleOff, quality } = episodeSessionStore.getState()
  const { language, video } = playerStore.getState().prefs
  const [kind, tag] = (isEpisode && selectedKey?.split(':')) || []
  const wanted = isEpisode ? quality : video.quality
  const own = episodeLanguageTag(language.preferred)
  return {
    kind: (['sub', 'hardsub', 'dub'] as const).find((name) => name === kind),
    language: tag,
    isSubtitleOff: isEpisode && isSubtitleOff,
    height: typeof wanted === 'number' ? wanted : undefined,
    audio: language.audio,
    tags: preferredLanguages([own, language.fallback]).slice(0, 12),
  }
}

/** A song opens the way the viewer listens now, not the way it was queued. */
const withMode = (item: TvQueueItem, isVideo: boolean | undefined) =>
  item.media.kind === 'music' && isVideo !== undefined
    ? { ...item, media: { ...item.media, isVideo } }
    : item

export const pageTvQueue = (chips: string[]): TvQueue | undefined => {
  const { queue, prefs } = playerStore.getState()
  const current = queue.items[queue.playOrder[queue.cursor] ?? '']
  if (!current) return undefined
  const isVideo =
    current.kind === 'music'
      ? musicSessionStore.getState().mode === 'video'
      : undefined
  return {
    uid: current.uid,
    items: itemsOf(queue).map((item) => withMode(item, isVideo)),
    isLoop: queue.repeat !== 'off',
    chain: current.kind === 'episode' ? enterEpisode(current.uid) : 0,
    stillAfter: prefs.queue.stillThereAfter,
    choice: choiceOf(current.kind === 'episode'),
    chips: chips.slice(0, 6),
  }
}
