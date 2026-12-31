/**
 * The news editor: the sentences code finds a problem in go to it together,
 * each with its reason and the facts it needs, never the page. A fix is kept
 * when code finds no problem in it and it still says the same; else the
 * sentence stays as it was, to be cut or flagged. What is still copied goes once
 * more, to the big model; what code will cut anyway is never asked.
 *
 * @module domains/news/services/composer/editor
 */
import type { PageArticle } from '@ai/agents/news-author'
import { editSentences } from '@ai/agents/news-editor'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import type { StoryInput } from '@news/utils/story-input'
import { keptFixes } from './edit-kept'
import { headlineProblem } from './headline'
import { noteEdit } from './edit-note'
import type { Ledger } from './ledger'
import { namelessIn } from './nameless'
import { withSlips } from './slips'
import { isOrphan } from './orphans'
import type { Planned } from './planned'
import { COPIED, type Problem, problemFinder } from './problems'

const MAX_SENTENCES = 20

/** Each sentence with a problem, once. */
const scan = (
  [headline, ...texts]: string[],
  finder: ReturnType<typeof problemFinder>,
  dated: readonly string[],
  isCut: (sentence: string) => boolean
) => {
  const find = withSlips(finder, dated)
  const found = new Map<string, Problem>()
  const title = isCut(headline) ? null : find(headline, [], true)
  if (title) found.set(headline, title)
  for (const text of texts) {
    const before: string[] = []
    let hasFallen = false
    for (const piece of piecesOf([text])) {
      hasFallen = isCut(piece) || isOrphan(piece, hasFallen, [], [])
      if (hasFallen) continue
      const problem = find(piece, before)
      if (problem) found.set(piece, problem)
      else before.push(piece)
    }
  }
  return [...found].slice(0, MAX_SENTENCES)
}

/** A sentence that already has a problem is told this one beside it. */
const addTo = (
  all: [string, Problem][],
  sentence: string,
  problem: Problem
) => {
  const known = all.find(([from]) => from === sentence)?.[1]
  if (!known) {
    all.unshift([sentence, problem])
    return
  }
  known.reasons.push(...problem.reasons)
  known.facts.push(...problem.facts)
  known.mayAdd = problem.mayAdd ?? known.mayAdd
  known.mayRewrite = problem.mayRewrite ?? known.mayRewrite
}

export interface Edited {
  story: StoryInput
  sources: string[]
  /** Paragraphs of the pages, their bare days with a year. */
  dated?: string[]
  ledger?: Ledger
  denied?: ReadonlyMap<string, string>
  plannedOf?: Planned
  /** Goes whatever an edit does to it. */
  isCut?: (sentence: string) => boolean
}

/** @returns `null` when there was nothing to ask, or no answer */
const editOnce = async (
  written: PageArticle,
  {
    story,
    sources,
    dated = sources,
    ledger,
    denied,
    plannedOf,
    isCut = () => false,
  }: Edited,
  isRetry: boolean
): Promise<PageArticle | null> => {
  const find = problemFinder(story, sources, denied, plannedOf)
  const isCopied = ({ reasons }: Problem) =>
    reasons.some((reason) => reason.startsWith(COPIED))
  const { headline, standfirst, body } = written
  const texts = [headline, standfirst, ...body.map((part) => part.text)]
  const all = scan(texts, find, dated, isCut)
  const unnamed = namelessIn(story, body[0]?.text)
  if (unnamed) addTo(all, ...unnamed)
  const unfit = headlineProblem(story, headline)
  if (unfit && !isCut(headline)) addTo(all, headline, unfit)
  const found = isRetry ? all.filter(([, problem]) => isCopied(problem)) : all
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
  const sentences = result.ok ? result.output.sentences : []
  const fixed = keptFixes(found, sentences, {
    story,
    dated,
    find,
    headline,
    unnamed: unnamed?.[0],
  })
  noteEdit(ledger, result, fixed.size)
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
