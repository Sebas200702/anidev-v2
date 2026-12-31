/**
 * Sends an action and answers what the server asks before doing it.
 *
 * @module domains/news/components/review-screen/negotiate
 */
import { confirmAction } from '@components/confirm'
import type { Action } from './actions'
import type { Answer } from './send'

/** More than fits a question: the rest is on the page. */
const LISTED = 8

const questionOf = (verb: string, answer: Answer) => {
  if (answer.reason === 'confirm-alerts') {
    const all = answer.alerts ?? []
    const more = all.length - LISTED
    const lines = all.slice(0, LISTED).map((line) => `• ${line}`)
    if (more > 0) lines.push(`and ${more} more on this page.`)
    return {
      title: `${verb} with ${all.length} open alerts?`,
      body: lines.join('\n'),
      confirmLabel: `${verb} anyway`,
      grant: { acknowledged: answer.digest, confirmWarnings: true },
    }
  }
  if (answer.reason === 'confirm-warnings') {
    return {
      title: `${verb} with ${answer.warnings} warnings?`,
      body: answer.message,
      confirmLabel: `${verb} anyway`,
      grant: { confirmWarnings: true },
    }
  }
  if (answer.reason !== 'confirm-overwrite') return null
  return {
    title: 'Replace the text a person edited?',
    body: answer.message,
    confirmLabel: 'Replace it',
    grant: { overwrite: true },
  }
}

/** Alerts can change between a question and its answer: asked twice at most. */
const ROUNDS = 3

/** @returns The server's last answer, or `null` when the editor said no. */
export const negotiate = async (
  ask: (extra: object) => Promise<Answer>,
  action: Action,
  anchor: HTMLElement
): Promise<Answer | null> => {
  const verb = action === 'save' ? 'Save' : 'Publish'
  let granted = {}
  let answer = await ask(granted)
  for (let round = 0; round < ROUNDS && !answer.ok; round++) {
    const question = questionOf(verb, answer)
    if (!question) break
    const { grant, ...text } = question
    const agreed = await confirmAction({ anchor, ...text })
    if (agreed !== 'confirm') return null
    granted = { ...granted, ...grant }
    answer = await ask(granted)
  }
  return answer
}
