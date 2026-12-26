import { describe, expect, it } from 'vitest'
import {
  premierePrecision,
  unconfirmedPremiereLabel,
} from '@utils/premiere-date'

const upcoming = (
  airedFrom: string | null,
  broadcastDay: string | null = null
) => ({ airedFrom, status: 'Not yet aired', broadcastDay })

describe('premierePrecision', () => {
  it('reads 1 January without a slot as a known year only', () => {
    expect(premierePrecision(upcoming('2027-01-01'))).toBe('year')
  })

  it('reads day 1 of another month without a slot as month only', () => {
    expect(premierePrecision(upcoming('2026-10-01'))).toBe('month')
    expect(premierePrecision(upcoming('2026-10-01T00:00:00.000Z', ''))).toBe(
      'month'
    )
  })

  it('trusts day 1 with a broadcast day and any other day', () => {
    expect(premierePrecision(upcoming('2026-10-01', 'Thursdays'))).toBe('day')
    expect(premierePrecision(upcoming('2026-10-10'))).toBe('day')
  })

  it('trusts aired titles and has nothing to say without a date', () => {
    expect(
      premierePrecision({
        airedFrom: '2016-01-01',
        status: 'Finished Airing',
        broadcastDay: null,
      })
    ).toBe('day')
    expect(premierePrecision(upcoming(null))).toBeNull()
  })
})

describe('unconfirmedPremiereLabel', () => {
  it('names what is missing', () => {
    expect(unconfirmedPremiereLabel('2027-01-01', 'year')).toBe(
      '2027 (date TBA)'
    )
    expect(unconfirmedPremiereLabel('2026-10-01', 'month')).toBe(
      'Oct 2026 (day TBA)'
    )
    expect(unconfirmedPremiereLabel('2026-10-10', 'day')).toBeUndefined()
  })
})
