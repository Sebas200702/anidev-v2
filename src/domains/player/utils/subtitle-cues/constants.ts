/**
 * Layout constants of the subtitle overlay.
 *
 * @module domains/player/utils/subtitle-cues/constants
 */

/** Height of one snapped line, in percent of the video height. */
export const LINE_STEP_PERCENT = 7

/** Space above the first snapped line, in percent of the video height. */
export const TOP_MARGIN_PERCENT = 4

/** Entities a cue may carry, decoded after the markup is stripped. */
export const CUE_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&nbsp;': ' ',
  '&lrm;': '‎',
  '&rlm;': '‏',
  '&quot;': '"',
}
