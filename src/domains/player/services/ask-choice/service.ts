/**
 * A question with a list of ways, on the shared confirmation.
 *
 * @module domains/player/services/ask-choice/service
 * @remarks
 * The main choice confirms and the others are its alternatives. A new
 * question cancels the one before it, so no promise hangs.
 */
import { confirmAction } from '@components/confirm'

export interface Choice {
  id: string
  label: string
  /** The main action: it takes the confirm button. */
  isPrimary?: boolean
}

export interface ChoiceRequest {
  title: string
  description?: string
  choices: readonly Choice[]
  /** Element pressed, for the confirmation to point at. */
  anchor?: HTMLElement | null
}

/** Asks the viewer; resolves with the chosen id, or `null` when dismissed. */
export const askChoice = async ({
  anchor,
  title,
  description,
  choices,
}: ChoiceRequest): Promise<string | null> => {
  const main = choices.find((choice) => choice.isPrimary) ?? choices[0]
  if (!main) return null
  const others = choices.filter((choice) => choice !== main)
  const answer = await confirmAction({
    anchor,
    title,
    body: description,
    confirmLabel: main.label,
    alternatives: others.length
      ? others.map(({ id, label }) => ({ id, label }))
      : undefined,
    tone: 'default',
  })
  return answer === 'confirm' ? main.id : answer
}
