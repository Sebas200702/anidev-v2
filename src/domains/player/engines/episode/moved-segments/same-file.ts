/**
 * Opening and ending known for the very file on screen, from another source.
 *
 * @module domains/player/engines/episode/moved-segments/same-file
 */
import type { SkipSegment } from '@anime/services/skip-times'
import type { EpisodeContext } from '@player/engines/episode/context'
import { sharesFile } from '@player/engines/episode/languages'
import type { EpisodePlaybackSource } from '@player/engines/episode/types'

/**
 * Per kind, the first segment of a source of the same file and audio: its
 * times need no moving. Subtitled and dubbed sources never mix.
 */
export const sameFileSegments = (
  ctx: EpisodeContext,
  playing: EpisodePlaybackSource | undefined
): SkipSegment[] => {
  const { sub = [], dub = [] } = ctx.data?.sources ?? {}
  const kind = [sub, dub].find((list) =>
    list.some(({ id }) => id === playing?.id)
  )
  const found = new Map<string, SkipSegment>()
  for (const source of kind ?? []) {
    const isTwin =
      source.id !== playing?.id &&
      sharesFile(source.provider, playing?.provider) &&
      source.audioLanguage === playing?.audioLanguage
    if (!isTwin) continue
    for (const segment of source.skipTimes ?? [])
      if (!found.has(segment.kind)) found.set(segment.kind, segment)
  }
  return [...found.values()]
}
