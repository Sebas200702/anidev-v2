import {
  formatOrderPosition,
  toOrderListRows,
} from '@components/order-list/helpers'
import type { OrderListEntry } from '@components/order-list/types'
import { describe, expect, it } from 'vitest'

const entry = (year?: string, season?: string): OrderListEntry => ({
  href: '/x',
  title: 'T',
  imageUrl: '',
  year,
  season,
  isCurrent: false,
})

describe('order list', () => {
  it('pads positions to the width of the longest one', () => {
    expect(formatOrderPosition(3, 4)).toBe('03')
    expect(formatOrderPosition(3, 120)).toBe('003')
  })

  it('does not print a repeated year again', () => {
    const rows = toOrderListRows([
      entry('2017', 'Winter'),
      entry('2017', 'Fall'),
      entry(undefined),
      entry('2017'),
      entry('2018'),
    ])
    expect(rows.map((row) => row.isRepeatedYear)).toEqual([
      false,
      true,
      false,
      false,
      false,
    ])
    expect(rows.map((row) => row.label)).toEqual(['01', '02', '03', '04', '05'])
  })
})
