/**
 * News rows into payloads. Fields are listed one by one, so approval data and
 * check flags cannot leak.
 *
 * @module domains/news/mappers/news-article/mapper
 */
import { ResponseValidationError } from '@shared/errors/response-validation-error'
import { newsBodySchema } from '@news/schemas'
import type {
  NewsArticle,
  NewsArticleRow,
  NewsCard,
  NewsCardRow,
} from '@news/types'

const toSummary = (row: NewsCardRow | NewsArticleRow) => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  standfirst: row.standfirst,
  language: row.language,
  type: row.type,
  publishedAt: row.publishedAt,
  updatedAt: row.updatedAt,
  readMinutes: row.readMinutes,
})

export const toNewsCard = (row: NewsCardRow): NewsCard => ({
  ...toSummary(row),
  mainEntity: row.mainEntity,
})

/** @throws {ResponseValidationError} When the stored body is not typed blocks */
export const toNewsArticle = (row: NewsArticleRow): NewsArticle => {
  const body = newsBodySchema.safeParse(row.body)
  if (!body.success) {
    throw new ResponseValidationError({ id: row.id }, body.error)
  }
  return {
    ...toSummary(row),
    composedBy: row.composedBy,
    body: body.data,
    entities: row.entities,
    sources: row.sources,
  }
}
