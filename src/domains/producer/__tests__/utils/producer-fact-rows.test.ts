import { describe, expect, it, vi } from 'vitest'
import type { MagazinePage } from '@producer/services/producer-magazine'
import { studioPageFixture } from '@producer/showcase/fixtures-studio'
import { buildMagazineInfoRows } from '@producer/utils/magazine-page/helpers'
import { buildStudioInfoRows } from '@producer/utils/studio-page/helpers'

vi.mock('@media/mappers/media-url', () => ({ buildMediaUrl: () => '/x' }))

const rowValue = (rows: { label: string; value: string }[], label: string) =>
  rows.find((row) => row.label === label)?.value

describe('studio and magazine facts', () => {
  const facts = { founder: ['A', 'B'], parent: ['Parent Co'], alias: ['Alt'] }

  it('shows headquarters, founders and parent on the studio page', () => {
    const rows = buildStudioInfoRows({ ...studioPageFixture, facts })
    expect(rowValue(rows, 'Headquarters')).toBe('Suginami, Tokyo')
    expect(rowValue(rows, 'Founders')).toBe('A, B')
    expect(rowValue(rows, 'Parent')).toBe('Parent Co')
    expect(rowValue(rows, 'Publisher')).toBeUndefined()
  })

  it('shows publisher and demographic on the magazine page only', () => {
    const rows = buildMagazineInfoRows({
      publisher: 'Shueisha',
      demographic: 'Shounen',
      facts,
      established: null,
      series: 1,
      segments: [],
      popular: [],
    } as unknown as MagazinePage)
    expect(rowValue(rows, 'Publisher')).toBe('Shueisha')
    expect(rowValue(rows, 'Demographic')).toBe('Shounen')
    expect(rowValue(rows, 'Headquarters')).toBeUndefined()
    expect(rowValue(rows, 'Founders')).toBeUndefined()
    expect(rowValue(rows, 'Also known as')).toBe('Alt')
  })
})
