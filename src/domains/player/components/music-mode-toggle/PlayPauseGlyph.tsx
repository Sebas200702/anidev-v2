/**
 * PlayPauseGlyph — the glyph of a play/pause button, with a busy ring.
 *
 * @module domains/player/components/music-mode-toggle/PlayPauseGlyph
 */
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
} from '@tabler/icons-react'
import { BusyGlyph } from './BusyGlyph'

/** Ring while `isBusy`, otherwise pause when playing and play when not. */
export function PlayPauseGlyph(
  props: Readonly<{
    isPlaying: boolean
    isBusy?: boolean
    className: string
  }>
) {
  if (props.isBusy) return <BusyGlyph className={props.className} />
  const Glyph = props.isPlaying ? IconPlayerPauseFilled : IconPlayerPlayFilled
  return <Glyph aria-hidden="true" className={props.className} />
}
