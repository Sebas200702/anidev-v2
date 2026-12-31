/**
 * An editor's writes. Every one names the version it was based on.
 *
 * @module domains/news/repositories/news-review/writes
 */
import { db } from '@db/client'
import { newsArticle } from '@db/schemas/news-article'
import { shownSql } from '@news/repositories/news-article'
import { recordEvent } from '@news/repositories/news-event'
import { and, eq, sql } from 'drizzle-orm'
import { chooseLink, type Tx } from './link'
import type { ArticleStatus, ReviewWrite } from './types'

const sameVersion = (id: number, version: string) =>
  and(eq(newsArticle.id, id), sql`${newsArticle.updatedAt}::text = ${version}`)

const saved = { id: newsArticle.id, slug: newsArticle.slug }

const textOf = async (tx: Tx, id: number) => {
  const found = await tx.execute(sql`SELECT md5(json_build_array(title,
    standfirst, body)::text) AS text FROM news_article WHERE id = ${id}`)
  return (found.rows[0] as { text: string } | undefined)?.text
}

/**
 * Locks the story before its article, the order the scraper uses, so no
 * source or link lands between this comparison and the commit.
 */
const isStillShown = async (
  tx: Tx,
  id: number,
  { shown, marked }: NonNullable<ReviewWrite['publish']>
) => {
  const [article] = await tx
    .select({ storyId: newsArticle.storyId })
    .from(newsArticle)
    .where(eq(newsArticle.id, id))
  if (!article) return true
  const { storyId } = article
  await tx.execute(
    sql`SELECT 1 FROM news_story WHERE id = ${storyId} FOR UPDATE`
  )
  const found = await tx.execute(shownSql(storyId))
  if ((found.rows[0] as { shown: string }).shown !== shown) return false
  if (!marked) return true
  // A reading may have changed the alerts that were agreed to.
  const now = await tx.execute(sql`SELECT md5(doubts::text || check_flags::text)
    AS marked FROM news_article WHERE id = ${id}`)
  return (now.rows[0] as { marked: string }).marked === marked
}

/**
 * The slug is never written here: it freezes with what the composer gave it.
 *
 * @returns `null` when the version is no longer current, `changed` when the
 * sources or links are not the ones a publish was shown.
 */
export const writeArticle = ({
  id,
  version,
  values,
  link,
  publish,
  editorId,
}: ReviewWrite) =>
  db.transaction(async (tx) => {
    if (publish && !(await isStillShown(tx, id, publish))) {
      return 'changed' as const
    }
    // Before the write: whether the text is another one.
    const before = values && (await textOf(tx, id))
    const [row] = await tx
      .update(newsArticle)
      .set({
        ...values,
        updatedAt: sql`now()`,
        ...(publish && {
          status: 'published' as const,
          publishedAt: sql`coalesce(${newsArticle.publishedAt}, now())`,
          approvedAt: sql`now()`,
          approvedBy: publish.approvedBy,
          approvedVia: 'person' as const,
        }),
      })
      .where(sameVersion(id, version))
      .returning({ ...saved, storyId: newsArticle.storyId })
    if (!row) return null
    if (link) await chooseLink(tx, row.storyId, link)
    await recordEvent(tx, {
      articleId: row.id,
      kind: publish ? 'published' : 'edited',
      editorId: publish ? publish.approvedBy : editorId,
      isPerson: true,
      hasText: !!before && before !== (await textOf(tx, id)),
      details: publish?.details,
    })
    return { id: row.id, slug: row.slug }
  })

const MOVED = (from: ArticleStatus, to: ArticleStatus) => {
  if (to === 'discarded') return 'discarded' as const
  return from === 'discarded' ? ('restored' as const) : ('unpublished' as const)
}

export const moveArticle = (
  id: number,
  version: string,
  from: ArticleStatus,
  to: ArticleStatus,
  editorId?: string
) =>
  db.transaction(async (tx) => {
    const [row] = await tx
      .update(newsArticle)
      .set({ status: to, updatedAt: sql`now()` })
      .where(and(sameVersion(id, version), eq(newsArticle.status, from)))
      .returning({ ...saved, version: sql<string>`updated_at::text` })
    if (!row) return null
    const kind = MOVED(from, to)
    await recordEvent(tx, { articleId: id, kind, editorId, isPerson: true })
    return row
  })
