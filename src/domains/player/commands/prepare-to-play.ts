/**
 * What starting something that is not in the queue does to the queue.
 *
 * @module domains/player/commands/prepare-to-play
 * @remarks
 * "Playing something else" is `keep` (the queue stays and the new item joins
 * it), `replace` (the queue is emptied first) or `ask`. Only the viewer's own
 * plays go through here: a page that merely loads its item in the dock is
 * not "playing something else". `ask` opens the in-app chooser; dismissing
 * it plays nothing.
 */
import { clientText } from '@shared/i18n/translate/client'
import { askChoice } from '@player/services/ask-choice'
import { isInRoom } from '@player/services/room-state'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import { dispatch } from './dispatch'

type Ask = () => Promise<string | null>

/** The element just pressed, for the question to point at. */
const getPressed = (): HTMLElement | null => {
  const active = globalThis.document?.activeElement
  if (!active || active === document.body) return null
  return active as HTMLElement
}

const askInApp: Ask = () =>
  askChoice({
    anchor: getPressed(),
    title: clientText('Replace your queue with this?'),
    description: clientText('Something is already in your queue.'),
    choices: [
      { id: 'replace', label: clientText('Replace queue'), isPrimary: true },
      { id: 'keep', label: clientText('Keep queue') },
    ],
  })

/** What waits for the open question to be answered with a yes. */
let held: (() => void)[] | undefined

/**
 * Runs `run` now or, while the viewer is being asked about the queue, after a
 * positive answer. For what comes along with a play, such as the next songs.
 */
export const afterQueueAnswer = (run: () => void): void => {
  if (held) held.push(run)
  else run()
}

/**
 * Settles the queue for a `playNow` of `item`, then runs `play`.
 *
 * @param play - Starts the item; not called when the viewer dismisses the question
 * @param ask - Asks the viewer: `replace`, `keep` or `null` (dismissed)
 */
export const prepareToPlay = async (
  item: Pick<MediaItem, 'resourceId'>,
  play: () => void,
  ask: Ask = askInApp
): Promise<void> => {
  // A room keeps its queue: playing something there adds it.
  if (isInRoom()) return play()
  const { queue, prefs } = playerStore.getState()
  const { onPlay } = prefs.queue
  const isQueued = queue.order.some(
    (uid) => queue.items[uid]?.resourceId === item.resourceId
  )
  if (onPlay === 'keep' || queue.order.length === 0 || isQueued) return play()
  if (onPlay === 'ask') {
    const waiting: (() => void)[] = []
    held = waiting
    const answer = await ask()
    // A newer question holds its own.
    if (held === waiting) held = undefined
    if (answer === null) return
    if (answer === 'replace') dispatch({ type: 'clear' })
    play()
    for (const run of waiting) run()
    return
  }
  dispatch({ type: 'clear' })
  play()
}
