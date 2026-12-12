/**
 * Embed commands that switch subtitles on and off.
 *
 * @module domains/player/engines/youtube/captions
 */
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
