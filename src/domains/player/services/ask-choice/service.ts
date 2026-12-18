/**
 * One question at a time, answered inside the app instead of `window.confirm`.
 *
 * @module domains/player/services/ask-choice/service
 * @remarks
 * `askChoice` returns a promise the `ChoiceDialog` of the shell answers. A
 * new question dismisses the one before it, so a promise never hangs.
 */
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

/** Asks the viewer; resolves with the chosen id, or `null` when dismissed. */
export const askChoice = (request: ChoiceRequest): Promise<string | null> => {
  answerChoice(null)
  return new Promise((resolve) => {
    pending = { ...request, resolve }
    notify()
  })
}
