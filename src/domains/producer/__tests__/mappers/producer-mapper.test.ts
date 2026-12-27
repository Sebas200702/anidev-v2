import { describe, expect, it } from 'vitest'
import { mapProducerCard, mapProducerDetails } from '@producer/mappers/producer'

describe('mapProducerCard', () => {
  it('keeps the name and falls back when there is none', () => {
    expect(mapProducerCard({ malId: 1, name: 'Bones', works: 3 })).toEqual({
      malId: 1,
      name: 'Bones',
      works: 3,
    })
    expect(mapProducerCard({ malId: 2, name: null, works: 0 }).name).toBe(
      'Producer 2'
    )
  })
})

describe('mapProducerDetails', () => {
  it('takes the first title as name and zero-fills missing roles', () => {
    const details = mapProducerDetails({
      producer: {
        malId: 4,
        established: '1998-10-01',
        about: null,
        website: null,
        country: null,
        nameNative: null,
        headquarters: null,
        publisher: null,
        demographic: null,
      },
      titles: [
        { title: 'Bones', type: 'Default' },
        { title: 'ボンズ', type: 'Japanese' },
      ],
      credits: [{ role: 'studio', works: 120 }],
    })
    expect(details.name).toBe('Bones')
    expect(details.titles).toHaveLength(2)
    expect(details.counts).toEqual({
      studio: 120,
      producer: 0,
      licensor: 0,
      serialization: 0,
      publisher: 0,
      imprint: 0,
    })
  })

  it('counts manga publisher and imprint credits', () => {
    const { counts } = mapProducerDetails({
      producer: {
        malId: 1,
        established: null,
        about: null,
        website: null,
        country: null,
        nameNative: null,
        headquarters: null,
        publisher: null,
        demographic: null,
      },
      titles: [{ title: 'Shueisha', type: 'Default' }],
      credits: [
        { role: 'publisher', works: 40 },
        { role: 'imprint', works: 5 },
        { role: 'serialization', works: 2 },
      ],
    })
    expect(counts).toMatchObject({
      publisher: 40,
      imprint: 5,
      serialization: 2,
    })
  })

  it('falls back to a generic name without titles', () => {
    const details = mapProducerDetails({
      producer: {
        malId: 9,
        established: null,
        about: null,
        website: null,
        country: null,
        nameNative: null,
        headquarters: null,
        publisher: null,
        demographic: null,
      },
      titles: [],
      credits: [],
    })
    expect(details.name).toBe('Producer 9')
  })
})
