import { describe, expect, it } from 'vitest'
import { mangaListRequestSchema } from '@manga/schemas/manga-schema'
import { getMangaDetailsSchema } from '@manga/schemas/manga-details-schema'

describe('mangaListRequestSchema — blank numerics (#149)', () => {
  it('does not coerce blank scores/year/page to 0', () => {
    const result = mangaListRequestSchema.safeParse({
      query: { scoreMin: '', scoreMax: '', year: '', page: '', limit: '' },
    })
    expect(result.success).toBe(true)
    if (!result.success) return
    expect(result.data.query.scoreMin).toBeUndefined()
    expect(result.data.query.scoreMax).toBeUndefined()
    expect(result.data.query.year).toBeUndefined()
    expect(result.data.query.page).toBe(1)
    expect(result.data.query.limit).toBe(10)
  })
})

describe('manga details — int32 id (#150)', () => {
  it('rejects ids above int32', () => {
    expect(
      getMangaDetailsSchema.safeParse({ params: { malId: '2147483648' } })
        .success
    ).toBe(false)
    expect(
      getMangaDetailsSchema.safeParse({ params: { malId: '2147483647' } })
        .success
    ).toBe(true)
  })
})
