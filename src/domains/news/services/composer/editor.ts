/**
 * The news editor: the sentences code finds a problem in go to it together,
 * each with its reason and the facts it needs, never the page. A fix is kept
 * when code finds no problem in it and it still says the same; what is still
 * copied goes once more, to a stronger model; else the sentence stays as it
 * was, to be cut or flagged.
 *
 * @module domains/news/services/composer/editor
 */
import type { PageArticle } from '@ai/agents/news-author'
import { editSentences } from '@ai/agents/news-editor'
import { addsDate } from '@news/utils/added-dates'
import { slipIn } from '@news/utils/fact-slips'
import { plainHeadline } from '@news/utils/headline-copied'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { isFaithful } from '@news/utils/reworded'
import { titlesOf } from '@news/utils/source-claims/titles'
import type { StoryInput } from '@news/utils/story-input'
import type { Ledger } from './ledger'
import { namelessIn } from './nameless'
import { namesOf } from './names'
import { withSlips } from './slips'
import type { Planned } from './planned'
import { COPIED, type Problem, problemFinder } from './problems'

const MAX_SENTENCES = 20

/** Each sentence with a problem, once. */
const scan = (
  [headline, ...texts]: string[],
  finder: ReturnType<typeof problemFinder>,
  dated: readonly string[]
) => {
  const find = withSlips(finder, dated)
  const found = new Map<string, Problem>()
  const title = find(headline, [], true)
  if (title) found.set(headline, title)
  for (const text of texts) {
    const before: string[] = []
    for (const piece of piecesOf([text])) {
      const problem = find(piece, before)
      if (problem) found.set(piece, problem)
      else before.push(piece)
    }
  }
  return [...found].slice(0, MAX_SENTENCES)
}

export interface Edited {
  story: StoryInput
  sources: string[]
  /** Paragraphs of the pages, their bare days with a year. */
  dated?: string[]
  ledger?: Ledger
  denied?: ReadonlyMap<string, string>
  plannedOf?: Planned
}

/** @returns `null` when there was nothing to ask, or no answer */
const editOnce = async (
  written: PageArticle,
  { story, sources, dated = sources, ledger, denied, plannedOf }: Edited,
  isRetry: boolean
): Promise<PageArticle | null> => {
  const find = problemFinder(story, sources, denied, plannedOf)
  const isAgain = ({ reasons }: Problem) =>
    reasons.some((reason) => reason.startsWith(COPIED))
  const { headline, standfirst, body } = written
  const texts = [headline, standfirst, ...body.map((part) => part.text)]
  const all = scan(texts, find, dated)
  const unnamed = namelessIn(story, body[0]?.text)
  if (unnamed) {
    const [sentence, problem] = unnamed
    const known = all.find(([from]) => from === sentence)?.[1]
    if (!known) all.unshift(unnamed)
    else {
      known.reasons.push(...problem.reasons)
      known.facts.push(...problem.facts)
      known.mayAdd = problem.mayAdd
    }
  }
  const found = isRetry ? all.filter(([, problem]) => isAgain(problem)) : all
  const isRun = ledger?.decide('editor', { marked: found.length })
  if (!(isRun ?? found.length > 0)) return null
  const result = await editSentences(
    found.map(([sentence, { reasons, facts }]) => ({
      sentence: sentence.slice(0, 600),
      reasons,
      facts,
    })),
    {
      isRetry,
      maxAttempts: ledger?.left('editor'),
    }
  )
  const fixed = new Map<string, string>()
  const sentences = result.ok ? result.output.sentences : []
  // Out of step, nothing tells which answers which.
  if (sentences.length === found.length) {
    for (const [index, [from, problem]] of found.entries()) {
      const isTitle = from === headline
      const to = isTitle
        ? plainHeadline(sentences[index], namesOf(story))
        : sentences[index]
      const isKept =
        !!to &&
        isFaithful(from, to, { ...problem, titles: titlesOf(story) }) &&
        !addsDate([from, ...problem.held].join(' '), to, dated) &&
        !find(to, [], isTitle) &&
        !slipIn(to, dated) &&
        (from !== unnamed?.[0] || !namelessIn(story, to))
      if (isKept) fixed.set(from, to)
    }
  }
  const { inputTokens = 0, outputTokens = 0 } = result.ok
    ? result.usage
    : (result.error?.usage ?? {})
  ledger?.note('editor', {
    requests: (result.ok ? result.requests : result.error?.requests) ?? 1,
    tokens: inputTokens + outputTokens,
    changed: fixed.size,
    ...(result.ok && { model: result.model }),
  })
  if (!result.ok) return null
  const apply = (text: string) => {
    const pieces = piecesOf([text])
    return pieces.some((piece) => fixed.has(piece))
      ? pieces.map((piece) => fixed.get(piece) ?? piece).join(' ')
      : text
  }
  return {
    headline: fixed.get(headline) ?? headline,
    standfirst: apply(standfirst),
    body: body.map((part) => ({ ...part, text: apply(part.text) })),
  }
}

export const editArticle = async (
  written: PageArticle,
  asked: Edited
): Promise<PageArticle> => {
  const once = await editOnce(written, asked, false)
  if (!once) return written
  return (await editOnce(once, asked, true)) ?? once
}
