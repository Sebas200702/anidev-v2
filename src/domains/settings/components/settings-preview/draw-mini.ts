/**
 * Draws the mini player preview: whether it shows, where and how wide.
 *
 * @module domains/settings/components/settings-preview/draw-mini
 */
import { clientText } from '@shared/i18n/translate/client'
import { readPrefs } from '@player/services/persistence'
import { type Find, setText } from './helpers'

/** Width of the screen the preview stands for. */
const SCREEN_PX = 1300
const GAP = '1rem'

/** Where the card sits for each place; "free" stands for a dropped one. */
const SPOTS = {
  'bottom-right': { right: GAP, bottom: GAP },
  'bottom-left': { left: GAP, bottom: GAP },
  'top-right': { right: GAP, top: GAP },
  'top-left': { left: GAP, top: GAP },
  free: { left: '30%', top: '20%' },
} as const

const SIDES = ['top', 'right', 'bottom', 'left'] as const

const NOTE = {
  sound: 'You leave, the sound goes on',
  stop: 'You leave, it stops',
} as const

export const drawMini = (find: Find) => {
  const mini = find('mini')
  const { isEnabled, width, place, onLeave } = readPrefs().mini
  if (!mini) return
  mini.hidden = !isEnabled
  mini.style.width = `${(width / SCREEN_PX) * 100}%`
  for (const side of SIDES) mini.style[side] = ''
  Object.assign(mini.style, SPOTS[place] ?? SPOTS['bottom-right'])
  const note = find('mini-note')
  if (!note) return
  note.hidden = isEnabled
  setText(note, clientText(NOTE[onLeave === 'sound' ? 'sound' : 'stop']))
}
