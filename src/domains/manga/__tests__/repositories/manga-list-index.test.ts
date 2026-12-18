/**
 * The default manga list (`NOT is_adult ORDER BY score, ranking, mal_id`) must
 * be served by a partial index in that exact order.
 */
import { getTableConfig } from 'drizzle-orm/pg-core'
import { describe, expect, it } from 'vitest'
import { manga } from '@db/schemas/manga'

describe('manga list index', () => {
  it('declares manga_list_score_idx as a partial index over the list order', () => {
    const idx = getTableConfig(manga).indexes.find(
      (i) => i.config.name === 'manga_list_score_idx'
    )
    expect(idx).toBeDefined()
    expect(idx?.config.columns).toHaveLength(3)
    expect(idx?.config.where).toBeDefined()
  })
})
