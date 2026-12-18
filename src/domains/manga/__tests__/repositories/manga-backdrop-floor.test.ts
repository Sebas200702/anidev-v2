/**
 * Parental floor of the manga backdrop's title-matched anime candidates.
 *
 * @module domains/manga/__tests__/repositories/manga-backdrop-floor
 */
import { PgDialect } from 'drizzle-orm/pg-core'
import { describe, expect, it, vi } from 'vitest'
import { chainResolving } from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { selectDistinct } = vi.hoisted(() => ({ selectDistinct: vi.fn() }))
vi.mock('@db/client', () => ({ db: { selectDistinct } }))

const { mangaBackdropRepository } = await import(
  '@manga/repositories/manga-backdrop'
)

describe('mangaBackdropRepository.findAnimeIdsByTitle', () => {
  it('never offers an adult anime as a backdrop candidate', async () => {
    const where = vi.fn()
    // Records the WHERE clause, then resolves the chain to no rows.
    const chain = chainResolving([])
    selectDistinct.mockReturnValue(
      new Proxy(chain as object, {
        get: (target, prop) =>
          prop === 'from'
            ? () => ({
                innerJoin: () => ({
                  where: (arg: unknown) => {
                    where(arg)
                    return chain
                  },
                }),
              })
            : Reflect.get(target, prop),
      })
    )

    await mangaBackdropRepository.findAnimeIdsByTitle([2])

    const rendered = new PgDialect().sqlToQuery(where.mock.calls[0][0]).sql
    expect(rendered).toContain('not "anime"."is_adult"')
  })
})
