/**
 * Two readers of different families: the second is asked only about what the
 * first supports, and a sentence stands when both support it. One reader alone
 * is no reading.
 *
 * @module domains/news/services/composer/two-readers
 */
import type { NewsDraft } from '@news/types'
import { type Answer, readAgain, type SecondReading } from './reading'
import type { StorySources } from './sources'

/** @param open - Sentences to ask about; every one without it */
export const readTwice = async (
  sources: Pick<StorySources, 'pages' | 'ledger' | 'heard'>,
  catalog: { text: string }[],
  draft: Pick<NewsDraft, 'title' | 'standfirst' | 'body' | 'modelName'>,
  open?: Iterable<string>
): Promise<SecondReading> => {
  const first = await readAgain(sources, catalog, draft, open)
  if (first.status !== 'read') return first
  const passed = [...first.answers].filter(
    ([, { verdict }]) => verdict === 'supported'
  )
  if (!passed.length) return first
  // Nobody left to ask, or nobody to tell apart: read by one alone.
  const isAlone = !first.model || sources.ledger?.left('checker') === 0
  if (isAlone) return { status: 'failed' }
  const second = await readAgain(
    sources,
    catalog,
    draft,
    passed.map(([text]) => text),
    first.model
  )
  if (second.status !== 'read') {
    return {
      status: 'failed',
      ...(second.status === 'failed' && second.isOutOfQuota && { ...second }),
    }
  }
  const answers = new Map<string, Answer>(first.answers)
  for (const [text, { places }] of passed) {
    const answer = second.answers.get(text)
    // Without an answer it was read by one alone: unread.
    if (!answer) answers.delete(text)
    else if (answer.verdict !== 'supported') answers.set(text, answer)
    else answers.set(text, { ...answer, places, alsoIn: answer.places })
  }
  return { status: 'read', answers, model: second.model }
}
