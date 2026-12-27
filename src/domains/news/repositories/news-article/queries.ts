/**
 * SQL fragments of the published-article reads, over `news_article a` joined to
 * `news_story s`.
 *
 * @module domains/news/repositories/news-article/queries
 */
import { sql, type SQL } from 'drizzle-orm'
import type { NewsListFilters } from '@news/types'
import { LINK_MIN_CONFIDENCE } from '@news/utils/news-links'
import { MANGA_TAB_ENTITIES, NEWS_TABS } from '@news/utils/news-tabs'
import { visibleLink } from './visible-links'

const iso = (column: string) =>
  sql.raw(
    `to_char(${column} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`
  )

export const summaryColumns = sql`a.id, a.slug, a.title, a.standfirst,
  a.language, s.type, ${iso('a.published_at')} AS "publishedAt",
  ${iso('a.updated_at')} AS "updatedAt",
  greatest(1, ceil(length(a.body::text) / 1100.0))::int AS "readMinutes"`

export const published = sql`FROM news_article a
  JOIN news_story s ON s.id = a.story_id
  WHERE a.status = 'published'`

const linkJson = sql`json_build_object('type', l.entity_type,
  'id', l.entity_id, 'isMain', l.is_main)`

// `::real` because the column is: `0.9::real >= 0.9` is false.
const links = sql`FROM news_story_entity l
  WHERE l.story_id = a.story_id AND ${visibleLink}
    AND l.confidence >= ${sql.raw(`${LINK_MIN_CONFIDENCE}::real`)}`

const linkOrder = sql`l.is_main DESC, l.confidence DESC, l.entity_type,
  l.entity_id`

export const mainEntity = sql`(SELECT ${linkJson} ${links}
  ORDER BY ${linkOrder} LIMIT 1) AS "mainEntity"`

export const detailColumns = sql`${summaryColumns},
  a.composed_by AS "composedBy", a.body,
  (SELECT coalesce(json_agg(${linkJson} ORDER BY ${linkOrder}), '[]')
    ${links}) AS entities,
  (SELECT coalesce(json_agg(json_build_object('name', g.source_name,
      'url', g.url) ORDER BY g.published_at NULLS LAST, g.id), '[]')
    FROM news_signal g WHERE g.story_id = a.story_id) AS sources`

const tabCondition = (tab: NonNullable<NewsListFilters['tab']>): SQL => {
  const mainType = sql`coalesce((SELECT l.entity_type ${links}
    ORDER BY ${linkOrder} LIMIT 1), '')`
  const manga = sql.join(
    MANGA_TAB_ENTITIES.map((type) => sql`${type}`),
    sql`, `
  )
  if (tab === 'manga') return sql`${mainType} IN (${manga})`
  const types = NEWS_TABS.find((entry) => entry.id === tab)?.types ?? []
  return sql`${mainType} NOT IN (${manga}) AND s.type IN (${sql.join(
    types.map((type) => sql`${type}`),
    sql`, `
  )})`
}

export const listConditions = ({
  language,
  type,
  tab,
  entityType,
  entityId,
}: NewsListFilters): SQL => {
  const conditions = [sql`a.language = ${language}`]
  if (type) conditions.push(sql`s.type = ${type}`)
  if (tab) conditions.push(tabCondition(tab))
  if (entityType && entityId) {
    conditions.push(sql`EXISTS (SELECT 1 ${links}
      AND l.entity_type = ${entityType} AND l.entity_id = ${entityId})`)
  }
  return sql.join(conditions, sql` AND `)
}
