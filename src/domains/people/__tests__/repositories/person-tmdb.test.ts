import { PgDialect } from 'drizzle-orm/pg-core'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@db/client'
import { personTmdbRepository } from '@people/repositories/person-tmdb'

vi.mock('@db/client', () => ({ db: { select: vi.fn() } }))

describe('personTmdbRepository.getFresh', () => {
  const where = vi.fn()

  beforeEach(() => {
    where.mockReturnValue({ limit: vi.fn().mockResolvedValue([]) })
    vi.mocked(db.select).mockReturnValue({
      from: () => ({ where }),
    } as never)
  })

  it('reads one row younger than 180 days less the page cache window', async () => {
    await expect(personTmdbRepository.getFresh(5)).resolves.toBeNull()
    const query = new PgDialect().sqlToQuery(where.mock.calls[0][0])
    expect(query.sql).toContain(
      '"person_tmdb"."fetched_at" > now() - make_interval(days => $2)'
    )
    expect(query.params).toEqual([5, 178])
  })
})
