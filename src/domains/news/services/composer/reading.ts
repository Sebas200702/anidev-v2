/**
 * The second reader of a model draft, against the same pages: one answer for
 * each sentence it is asked about. One request. Anything unexpected is
 * `failed`, and tells nothing.
 *
 * @module domains/news/services/composer/reading
 */
import {
  checkNewsArticle,
  type NewsCheckerAnswer,
} from '@ai/agents/news-checker'
import { pageLines } from '@ai/tools'
import type { NewsDraft } from '@news/types'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { withDays, withYears } from '@news/utils/support'
import { textsOf } from './texts'
import { logger } from '@utils/logger-util'
import type { StorySources } from './sources'
import { lackOf } from './lack'

/** More than an article has: the rest stays unread, so it is in doubt. */
const MAX_ASKED = 60

export interface Answer {
  verdict: NewsCheckerAnswer['verdict']
  places: string[]
  /** Words of the sentence itself, or empty. */
  missing: string
  /** Of the other reader, when both support it. */
  alsoIn?: string[]
}

export type SecondReading =
  | {
      status: 'read'
      answers: Map<string, Answer>
      /** Who answered last. */
      model: string
    }
  /** `isOutOfQuota`: no model could be asked, so nothing was tried. */
  | { status: 'failed'; isOutOfQuota?: true }
  | { status: 'skipped' }

const WORST = ['not supported', 'unclear', 'supported'] as const

/** Of two answers for one sentence the worse one stands. */
const answersOf = (
  given: readonly NewsCheckerAnswer[],
  asked: ReadonlyMap<number, string>
): Map<string, Answer> => {
  const answers = new Map<string, Answer>()
  for (const { number, places, missing: lack, ...told } of given) {
    const sentence = asked.get(number)
    if (!sentence) continue
    const missing = lackOf(lack, sentence)
    // It lacks words and is supported: the model contradicts itself.
    const isTorn = told.verdict === 'supported' && missing !== ''
    const verdict = isTorn ? 'unclear' : told.verdict
    const before = answers.get(sentence)
    if (before && WORST.indexOf(before.verdict) <= WORST.indexOf(verdict)) {
      continue
    }
    // Words of a page may not come back through it.
    const isOwn = sentence.toLowerCase().includes(missing.toLowerCase())
    answers.set(sentence, {
      verdict,
      places,
      missing: isOwn ? missing : '',
    })
  }
  return answers
}

/** @param open - Sentences to ask about; the others only give the context */
export const readAgain = async (
  { pages, ledger, heard }: Pick<StorySources, 'pages' | 'ledger' | 'heard'>,
  catalog: { text: string }[],
  draft: Pick<NewsDraft, 'title' | 'standfirst' | 'body' | 'modelName'>,
  open?: Iterable<string>,
  /** Who read it first: the other reader is of a third family. */
  firstReader?: string
): Promise<SecondReading> => {
  try {
    const [writerProvider, ...name] = draft.modelName?.split('/') ?? []
    const writerModel = name.join('/')
    if (!writerModel) return { status: 'failed' }
    const sentences = [...new Set(piecesOf(textsOf(draft)))]
    const wanted = new Set(open ?? sentences)
    const asked = new Map(
      sentences
        .flatMap((text, at) =>
          wanted.has(text) ? [[at + 1, text] as const] : []
        )
        .slice(0, MAX_ASKED)
    )
    if (!asked.size) return { status: 'skipped' }
    const result = await checkNewsArticle(
      {
        // A bare day has the year of its page, and a past weekday its date.
        sources: pages.flatMap((page) =>
          pageLines({
            ...page,
            paragraphs: page.paragraphs.map((text) =>
              withDays(withYears(text, page.date), page.date)
            ),
          })
        ),
        catalog: catalog.map(({ text }) => text),
        sentences,
        asked: [...asked.keys()],
      },
      {
        writerProvider,
        writerModel,
        editorModels: ledger?.editors() ?? [],
        firstReader,
        maxAttempts: ledger?.left('checker'),
      }
    )
    if (!result.ok) {
      const reason = result.error?.reason
      const requests = result.error?.requests ?? 0
      const { inputTokens = 0, outputTokens = 0 } = result.error?.usage ?? {}
      const tokens = inputTokens + outputTokens
      ledger?.note('checker', { requests, tokens, changed: 0 })
      const isOut = reason === 'exhausted' || reason === 'unavailable'
      return { status: 'failed', ...(isOut && { isOutOfQuota: true }) }
    }
    const answers = answersOf(result.output.answers, asked)
    const { inputTokens = 0, outputTokens = 0 } = result.usage ?? {}
    ledger?.note('checker', {
      requests: result.requests ?? 1,
      tokens: inputTokens + outputTokens,
      changed: [...answers.values()].filter((a) => a.verdict !== 'supported')
        .length,
    })
    const { model } = result
    heard?.push({ model, answers })
    return answers.size
      ? { status: 'read', answers, model }
      : { status: 'failed' }
  } catch (error) {
    logger.warn({ reason: (error as Error).name }, 'Second reading failed')
    return { status: 'failed' }
  }
}
