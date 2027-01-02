/**
 * Says the audio and quality picks that differ from the ones the TV has.
 *
 * @module domains/player/cast/tv-link/choices
 */
import type { ReceiverMedia } from '@player/cast/types'
import type { TvChange, TvLinkDeps } from './types'

type Announce = (change: TvChange, value: string, title: string) => void

export const createChoices = (
  deps: TvLinkDeps,
  announce: Announce,
  isShown: (media: ReceiverMedia) => boolean
) => {
  let choices: string[] = []
  return {
    reset() {
      choices = deps.context().chips
    },
    added(media: ReceiverMedia) {
      const { chips } = deps.context()
      const added = isShown(media)
        ? chips.filter((c) => !choices.includes(c))
        : []
      choices = chips
      // Another audio brings its own quality: one notice, the one asked for.
      const isAudio = added.some((chip) => chip.startsWith('Audio '))
      return isAudio
        ? added.filter((chip) => !/quality$|^\d+p$/.test(chip))
        : added
    },
    announce(chip: string) {
      if (chip.startsWith('Audio '))
        announce('audio', chip.slice('Audio '.length), chip)
      else if (chip === 'Auto quality') announce('quality', 'auto', chip)
      else if (/^\d+p$/.test(chip)) announce('quality', chip, `Quality ${chip}`)
    },
  }
}
