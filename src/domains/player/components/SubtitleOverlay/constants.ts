/**
 * Constants of the subtitle overlay.
 *
 * @module domains/player/components/SubtitleOverlay/constants
 */
import type { CueLike } from '@player/utils/subtitle-cues'

/** Line shown while the style panel is open. */
export const SAMPLE_CUE: CueLike = {
  text: 'This is how your subtitles will look.',
  line: 'auto',
  snapToLines: true,
  position: 'auto',
  size: 100,
  align: 'center',
}
