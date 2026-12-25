/**
 * One question at a time, answered inside the app instead of `window.confirm`.
 *
 * @module domains/player/services/ask-choice/service
 * @remarks
 * A question with up to two ways runs on the shared confirmation. It holds no
 * more than that, so three or more are answered by the `ChoiceDialog` of the
 * shell. A new question dismisses the one before it, so no promise hangs.
 */
import { confirmAction } from '@components/confirm'

export interface Choice {
  id: string
  label: string
  /** The main action: it takes the focus first. */
  isPrimary?: boolean
}

export interface ChoiceRequest {
  title: string
  description?: string
  choices: readonly Choice[]
  /** Element pressed, for the confirmation to point at. */
  anchor?: HTMLElement | null
}

type Pending = ChoiceRequest & { resolve: (id: string | null) => void }

let pending: Pending | undefined
const listeners = new Set<() => void>()

const notify = () => {
  for (const listener of listeners) listener()
}

export const getPendingChoice = (): ChoiceRequest | undefined => pending

export const subscribeChoice = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Answers the open question; `null` dismisses it. Unknown ids are ignored. */
export const answerChoice = (id: string | null): void => {
  if (!pending) return
  if (id !== null && !pending.choices.some((choice) => choice.id === id)) return
  const { resolve } = pending
  pending = undefined
  resolve(id)
  notify()
}

/** The main choice confirms; the other one is the middle action. */
const askToConfirm = async ({
  anchor,
  title,
  description,
  choices,
}: ChoiceRequest): Promise<string | null> => {
  const main = choices.find((choice) => choice.isPrimary) ?? choices[0]
  if (!main) return null
  const other = choices.find((choice) => choice !== main)
  const answer = await confirmAction({
    anchor,
    title,
    body: description,
    confirmLabel: main.label,
    alternative: other && { id: other.id, label: other.label },
    tone: 'default',
  })
  return answer === 'confirm' ? main.id : answer
}

/** Asks the viewer; resolves with the chosen id, or `null` when dismissed. */
export const askChoice = (request: ChoiceRequest): Promise<string | null> => {
  answerChoice(null)
  if (request.choices.length <= 2) return askToConfirm(request)
  return new Promise((resolve) => {
    pending = { ...request, resolve }
    notify()
  })
}
