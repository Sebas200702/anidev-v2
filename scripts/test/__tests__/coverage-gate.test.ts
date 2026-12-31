import { describe, expect, it } from 'vitest'
import { coverageTotals, failedThresholds } from '../coverage-gate'

const lcov = [
  'SF:a.ts',
  'FNF:2',
  'FNH:1',
  'LF:10',
  'LH:10',
  'end_of_record',
  'SF:b.ts',
  'FNF:0',
  'FNH:0',
  'LF:10',
  'LH:5',
  'end_of_record',
].join('\n')

describe('coverage gate', () => {
  it('adds lines and functions across every file', () => {
    expect(coverageTotals(lcov)).toEqual({ lines: 75, functions: 50 })
  })

  it('names only the totals under their minimum', () => {
    const totals = { lines: 95, functions: 93.9 }
    expect(failedThresholds(totals, { lines: 95, functions: 94 })).toEqual([
      'functions 93.90% < 94%',
    ])
  })

  it('counts an empty report as uncovered', () => {
    expect(coverageTotals('')).toEqual({ lines: 0, functions: 0 })
  })
})
