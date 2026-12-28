/**
 * Merges a polled playback payload into the one the player already holds.
 *
 * @module domains/player/engines/episode/playback/merge
 * @remarks
 * Every poll re-signs stream URLs, so the same source id arrives with a new
 * `url`. Replacing the held object would reload the media element and can
 * trip the failure watcher. Items already held keep their previous object;
 * the server order is preserved and items that vanished drop. A source is
 * held by its id, a subtitle track by its file: its id is only its position
 * in a list that changes.
 */
import { fileOf } from '@player/engines/episode/cue-files'
import type {
  EpisodeSubtitleTrack,
  PlaybackData,
} from '@player/engines/episode/types'

/** `held` itself when the merged list has its very items in its order. */
const unlessSame = <T>(held: T[], merged: T[]): T[] =>
  merged.length === held.length &&
  merged.every((item, index) => item === held[index])
    ? held
    : merged

const mergeById = <T extends { id: string | number }>(
  held: T[],
  incoming: T[]
): T[] => {
  const heldById = new Map(held.map((item) => [item.id, item]))
  const merged = incoming.map((item) => heldById.get(item.id) ?? item)
  return unlessSame(held, merged)
}

const trackKey = (track: EpisodeSubtitleTrack): string =>
  `${track.provider}|${track.language}|${fileOf(track)}`

/** A newcomer whose position is the id of another track gets a free one. */
const mergeTracks = (
  held: EpisodeSubtitleTrack[],
  incoming: EpisodeSubtitleTrack[]
): EpisodeSubtitleTrack[] => {
  const heldByKey = new Map(held.map((track) => [trackKey(track), track]))
  const found = incoming.map((track) => {
    const key = trackKey(track)
    const kept = heldByKey.get(key)
    heldByKey.delete(key)
    return { track: kept ?? track, isHeld: kept !== undefined }
  })
  const taken = new Set(
    found.filter(({ isHeld }) => isHeld).map(({ track }) => track.id)
  )
  let free = Math.max(0, ...[...held, ...incoming].map(({ id }) => id))
  const merged = found.map(({ track, isHeld }) => {
    if (isHeld) return track
    const isTaken = taken.has(track.id)
    const id = isTaken ? ++free : track.id
    taken.add(id)
    return isTaken ? { ...track, id } : track
  })
  return unlessSame(held, merged)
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
  const subtitles = mergeTracks(previous.subtitles, incoming.subtitles)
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
