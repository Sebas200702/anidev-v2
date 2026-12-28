/**
 * The two readers on the sentences of a stored article that nobody has
 * checked, and on nothing else. The text is never written.
 *
 * @module domains/news/services/composer/check-text
 */
import { withoutRepeats } from '@news/mappers/source-page'
import type { StoryRecord } from '@news/repositories/news-draft'
import { readSourcePages } from '@news/services/source-pages'
import type { NewsBlock } from '@news/types'
import { piecesIn } from '@news/utils/edited'
import type { Heard } from '@news/utils/evidence'
import type { Doubt } from '@news/utils/news-doubts'
import { buildStoryInput, readCatalog } from '@news/utils/story-input'
import { loadMaterial } from './material'
import { openIn, vetoed } from './open'
import { placesOf } from './places'
import { readingRecord } from './record-of'
import { marksAfter } from './text-marks'
import { readTwice } from './two-readers'
import { verdictsOf } from './verdicts'

export interface CheckedText {
  title: string
  standfirst: string
  body: NewsBlock[]
  modelName: string | null
  doubts: Doubt[]
}

export type TextCheck =
  | { status: 'nothing' }
  | { status: 'no-answer'; isOutOfQuota: boolean }
  | { status: 'checked'; doubts: Doubt[]; details: Record<string, unknown> }

/** Changed sentences; all of them when nobody ever read the draft. */
const targetsOf = (article: CheckedText) => {
  const pieces = [...new Set(piecesIn(article))]
  if (article.doubts.some(({ code }) => code === 'no-reading')) return pieces
  const unchecked = new Set(
    article.doubts.flatMap(({ kind, quote }) =>
      kind === 'unchecked' && quote ? [quote] : []
    )
  )
  return pieces.filter((piece) => unchecked.has(piece))
}

export const checkText = async (
  story: StoryRecord,
  article: CheckedText
): Promise<TextCheck> => {
  const targets = targetsOf(article)
  if (!targets.length) return { status: 'nothing' }
  const unanswered = { status: 'no-answer' as const, isOutOfQuota: false }
  const found = await readSourcePages(story.signals)
  const pages = withoutRepeats(found.pages)
  if (!pages.length) return unanswered
  const material = await loadMaterial(story)
  const { catalog } = readCatalog(material)
  // A text no model wrote has no family to keep away from.
  const modelName = article.modelName ?? 'person/unknown'
  const draft = {
    ...article,
    modelName,
    // The readers look only at the words, whoever wrote them.
    composedBy: 'model' as const,
    checkFlags: [],
  }
  const heard: Heard[] = []
  const seen = await readTwice({ pages, heard }, catalog, draft, targets)
  if (seen.status !== 'read') {
    const isOutOfQuota = seen.status === 'failed' && !!seen.isOutOfQuota
    return { ...unanswered, isOutOfQuota }
  }
  const places = placesOf(pages, catalog)
  const open = vetoed(openIn(draft, buildStoryInput(material), places, []))
  const doubts = marksAfter(
    article.doubts,
    targets.filter((target) => seen.answers.has(target)),
    targets,
    verdictsOf(draft, open, seen)
  )
  return {
    status: 'checked',
    doubts,
    details: {
      models: { checker: [...new Set(heard.map(({ model }) => model))] },
      ...readingRecord(found.seen, pages, draft, heard),
    },
  }
}
