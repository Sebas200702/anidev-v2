/**
 * Merges a polled playback payload into the one the player already holds.
 *
 * @module anime/components/videojs-episode-player/merge-playback
 * @remarks
 * Every poll re-signs stream URLs, so the same source id arrives with a new
 * `url`. Replacing the held object would reload the media element and can
 * trip the failure watcher. Items whose `id` is already held keep their
 * previous object; the server order is preserved and ids that vanished drop.
 */
import type { PlaybackData } from './use-playback-hydration'

const mergeById = <T extends { id: string | number }>(
  held: T[],
  incoming: T[]
): T[] => {
  const heldById = new Map(held.map((item) => [item.id, item]))
  const merged = incoming.map((item) => heldById.get(item.id) ?? item)
  const isSame =
    merged.length === held.length &&
    merged.every((item, index) => item === held[index])
  return isSame ? held : merged
}

/**
 * @param previous - Playback currently rendered
 * @param incoming - Fresh payload from the playback endpoint
 * @returns `previous` itself when nothing new arrived
 */
export const mergePlayback = (
  previous: PlaybackData,
  incoming: PlaybackData
): PlaybackData => {
  const sub = mergeById(previous.sources.sub, incoming.sources.sub)
  const dub = mergeById(previous.sources.dub, incoming.sources.dub)
  const subtitles = mergeById(previous.subtitles, incoming.subtitles)
  const isLanguagesSame =
    JSON.stringify(previous.languages) === JSON.stringify(incoming.languages)
  if (
    sub === previous.sources.sub &&
    dub === previous.sources.dub &&
    subtitles === previous.subtitles &&
    isLanguagesSame
  )
    return previous
  return {
    sources:
      sub === previous.sources.sub && dub === previous.sources.dub
        ? previous.sources
        : { sub, dub },
    subtitles,
    languages: isLanguagesSame ? previous.languages : incoming.languages,
  }
}
