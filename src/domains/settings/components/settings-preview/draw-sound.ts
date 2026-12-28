/**
 * Draws the response of the equalizer on the Sound page.
 *
 * @module domains/settings/components/settings-preview/draw-sound
 */
import { clientText } from '@shared/i18n/translate/client'
import { getResponse } from '@player/engines/audio-chain/response'
import { readPrefs } from '@player/services/persistence'
import type { EqProfile } from '@player/types'
import { type Find, setText } from './helpers'

const WIDTH = 320
const HEIGHT = 120
/** dB the top and the bottom of the drawing stand for. */
const SPAN_DB = 18
const POINTS = 64

const NAMES: Record<EqProfile, string> = {
  flat: 'Flat',
  bass: 'Bass boost',
  treble: 'Treble boost',
  vocals: 'Vocals',
  night: 'Night',
  cinema: 'Cinema',
  loudness: 'Loudness',
  custom: 'Custom',
}

const toY = (db: number) =>
  HEIGHT / 2 -
  (Math.max(-SPAN_DB, Math.min(SPAN_DB, db)) / SPAN_DB) * (HEIGHT / 2 - 4)

/** SVG path of a response in dB, left to right. */
export const buildCurvePath = (response: readonly number[]): string =>
  response
    .map(
      (db, index) =>
        `${index === 0 ? 'M' : 'L'}${((index / (response.length - 1)) * WIDTH).toFixed(1)} ${toY(db).toFixed(1)}`
    )
    .join('')

export const drawSound = (find: Find) => {
  const { audio } = readPrefs()
  find('curve')?.setAttribute('d', buildCurvePath(getResponse(audio, POINTS)))
  const preamp = audio.preamp > 0 ? `+${audio.preamp}` : String(audio.preamp)
  setText(
    find('eq-text'),
    `${clientText(NAMES[audio.profile])} · ${clientText('preamp {value} dB', { value: preamp })}`
  )
}
