/**
 * Embed commands that switch subtitles on and off.
 *
 * @module domains/player/engines/youtube/captions
 */
import type { EngineSnapshot } from '@player/types'
import { CAPTIONS_MODULE } from './constants'

/** One embed command: function name plus arguments. */
export type EmbedCommand = readonly [func: string, args: unknown[]]

/**
 * Commands that show the track of `languageCode`, or unload the module.
 *
 * @param languageCode - Track language, or `null` to hide subtitles
 */
export const buildCaptionCommands = (
  languageCode: string | null
): EmbedCommand[] =>
  languageCode === null
    ? [['unloadModule', [CAPTIONS_MODULE]]]
    : [
        ['loadModule', [CAPTIONS_MODULE]],
        ['setOption', [CAPTIONS_MODULE, 'track', { languageCode }]],
      ]

/**
 * Sends the captions commands and returns the snapshot with the new choice.
 *
 * @param send - Sends a command to the embed (queued until ready)
 * @param snapshot - Current snapshot
 * @param languageCode - Track language, or `null` to hide subtitles
 */
export const applyCaptions = (
  send: (func: string, args?: unknown[]) => void,
  snapshot: EngineSnapshot,
  languageCode: string | null
): EngineSnapshot => {
  for (const [func, args] of buildCaptionCommands(languageCode))
    send(func, args)
  const { tracks = [] } = snapshot.captions ?? {}
  return {
    ...snapshot,
    captions: { tracks, active: languageCode ?? undefined },
  }
}
