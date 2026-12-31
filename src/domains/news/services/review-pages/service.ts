/**
 * What the review page renders. The editor is checked before anything is
 * read; `null` is the page's 404.
 *
 * @module domains/news/services/review-pages/service
 */
import { editorIdOf } from '@news/policies/editor'
import { newsReviewRepository } from '@news/repositories/news-review'
import { int32IdSchema } from '@shared/schemas/query-schema'
import { decisionLine, loadHistory } from './history'
import { loadRow } from './rows'
import { loadSelected } from './selected'
import type { ReviewPage, ReviewTab } from './types'

/** Nothing leaves the queue by itself. */
const LISTED = 100

type Locals = Pick<App.Locals, 'user'>

const idOf = (raw: string): number | null => {
  if (!/^[1-9]\d*$/.test(raw)) return null
  const id = int32IdSchema.safeParse(Number(raw))
  return id.success ? id.data : null
}

export const reviewPageService = {
  async page(
    locals: Locals,
    { id: raw, tab: asked }: { id?: string; tab?: string | null } = {}
  ): Promise<ReviewPage | null> {
    const editorId = editorIdOf(locals)
    if (!editorId) return null
    const named = raw === undefined ? null : idOf(raw)
    if (raw !== undefined && named === null) return null
    const chosen = named ? await loadSelected(named) : null
    if (named && !chosen) return null

    const [drafts, thinIds, published] = await Promise.all([
      newsReviewRepository.listDraftIds(LISTED),
      newsReviewRepository.listThinIds(LISTED),
      newsReviewRepository.listPublished(LISTED),
    ])
    const isPublic = chosen
      ? chosen.status === 'published'
      : asked === 'published'
    const tab: ReviewTab = isPublic ? 'published' : 'waiting'
    const listed = isPublic
      ? published.map((item) => loadRow(item.id, item))
      : drafts.map((id) => loadRow(id))
    const loaded = async (items: ReturnType<typeof loadRow>[]) =>
      (await Promise.all(items)).flatMap((row) => row ?? [])
    // Ready ones first, each group newest first.
    const rows = (await loaded(listed)).toSorted(
      (a, b) => a.urgency - b.urgency
    )
    const thin = isPublic ? [] : await loaded(thinIds.map((id) => loadRow(id)))
    const first = rows[0]?.id
    const selected = chosen ?? (first ? await loadSelected(first) : null)
    const shownId = named ?? first
    const [history, stats] = await Promise.all([
      selected && shownId ? loadHistory(shownId, editorId) : [],
      decisionLine(),
    ])
    return {
      tab,
      counts: { waiting: drafts.length, published: published.length },
      rows,
      thin,
      selected,
      history,
      stats,
      isChosen: chosen !== null,
    }
  },
}
