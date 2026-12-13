import {
  getBarWidths,
  getChartSummary,
  getInfoRowIcon,
} from '@components/entity-page/helpers'
import { IconCake, IconInfoCircle, IconMicrophone2 } from '@tabler/icons-react'
import { describe, expect, it } from 'vitest'

describe('getBarWidths', () => {
  it('scales against the largest value and keeps tiny values visible', () => {
    expect(
      getBarWidths([
        { label: 'a', value: 100 },
        { label: 'b', value: 50 },
        { label: 'c', value: 1 },
        { label: 'd', value: 0 },
      ])
    ).toEqual([100, 50, 2, 0])
  })

  it('returns zeros for empty data', () => {
    expect(getBarWidths([{ label: 'a', value: 0 }])).toEqual([0])
  })
})

describe('getChartSummary', () => {
  it('names the peak and its label', () => {
    expect(
      getChartSummary(
        [
          { label: '2016', value: 9 },
          { label: '2017', value: 14 },
        ],
        'anime'
      )
    ).toBe('Peak 14 anime in 2017')
  })

  it('is empty without data', () => {
    expect(getChartSummary([], 'anime')).toBe('')
  })
})

describe('getInfoRowIcon', () => {
  it('matches the label by word, most specific first', () => {
    expect(getInfoRowIcon('Born')).toBe(IconCake)
    expect(getInfoRowIcon('Voice roles')).toBe(IconMicrophone2)
  })

  it('never leaves a row without a glyph', () => {
    expect(getInfoRowIcon('Language')).toBe(IconInfoCircle)
  })
})
