/**
 * Draws the queue preview: what it holds, and what happens at its end.
 *
 * @module domains/settings/components/settings-preview/draw-queue
 */
import { clientText } from '@shared/i18n/translate/client'
import { readPrefs } from '@player/services/persistence'
import { type Find, setText } from './helpers'

const NOTE = {
  combined: 'Episodes, songs and chapters in one line',
  episodes: 'Only episodes. Songs and chapters wait in their own queue',
} as const
const END = {
  stop: 'Then it stops',
  restart: 'Then it starts again',
  next: 'Then the next season',
  similar: 'Then something similar',
  exit: 'Then it closes the player',
} as const

export const drawQueue = (find: Find) => {
  const { isCombined, onEnd } = readPrefs().queue
  const root = find('queue-end')?.parentElement
  for (const item of root?.querySelectorAll<HTMLElement>(
    '[data-preview-kind]'
  ) ?? []) {
    item.hidden = !isCombined && item.dataset.previewKind !== 'anime'
  }
  setText(
    find('queue-note'),
    clientText(isCombined ? NOTE.combined : NOTE.episodes)
  )
  setText(find('queue-end'), clientText(END[onEnd]))
}
