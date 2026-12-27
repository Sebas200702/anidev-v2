/**
 * Songs and streaming services of several sources.
 *
 * @module domains/news/utils/story-input/media
 */
import { fold, sameName } from './clashes'
import { type Clash, type Read, unique } from './resolver'
import type { Song } from './types'

export const songsOf = (reads: Read[], clash: Clash): Song[] => {
  const all = reads.flatMap((read) => read.songs)
  const disputed = ['opening', 'ending'].filter((slot) =>
    clash(
      `the ${slot} song`,
      (read) => read.songs.filter((s) => s.slot === slot).map((s) => s.song),
      sameName
    )
  )
  const kept = all.filter((song) => !disputed.includes(song.slot))
  const keyed = kept.map((s) => [fold(`${s.artist}|${s.song}`), s] as const)
  return [...new Map(keyed).values()].slice(0, 4)
}

export const streamingOf = (reads: Read[], clash: Clash) => {
  const all = reads.flatMap((read) => read.streaming)
  return unique(all.map((s) => s.service))
    .slice(0, 4)
    .map((service) => {
      const regions = (read: Read) =>
        read.streaming.filter((s) => s.service === service).map((s) => s.region)
      const isDisputed = clash(`where ${service} streams`, regions)
      const region = all.find((s) => s.service === service && s.region)?.region
      return { service, region: isDisputed ? '' : (region ?? '') }
    })
}
