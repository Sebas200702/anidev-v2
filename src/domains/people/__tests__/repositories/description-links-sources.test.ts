/**
 * SQL shape of the description link sources.
 *
 * @module domains/people/__tests__/repositories/description-links-sources
 */
import { describe, expect, it, vi } from 'vitest'
import { renderWhere } from '@shared/__tests__/helpers/drizzle-capture'

vi.mock('@config/env', () => ({
  env: { DATABASE_URL: 'postgres://test:test@localhost:5432/test' },
}))

const { LINK_SOURCES } = await import(
  '@people/repositories/description-links/sources'
)

describe('LINK_SOURCES adult floor', () => {
  it.each(['anime', 'manga'] as const)(
    'never resolves an adult %s to an internal link',
    (kind) => {
      for (const source of Object.values(LINK_SOURCES[kind])) {
        const where = source?.where
        expect(where).toBeDefined()
        if (!where) continue
        const { sql } = renderWhere(where)
        expect(sql).toContain('NOT')
        expect(sql).toContain('is_adult')
      }
    }
  )
})
