/**
 * Tests for the catalog status vocabulary.
 *
 * @module shared/__tests__/utils/status
 * @remarks
 * Every raw value below was read from the local database (`anime.status`,
 * `manga.status`), so a new upstream spelling surfaces here first.
 */
import { describe, expect, it } from 'vitest'
import {
  getStatusChipParts,
  getStatusLabel,
  getStatusMarkClass,
  normalizeStatus,
  STATUS_CHIP_CLASSES,
} from '@utils/status'

const RAW_STATUSES = [
  ['Currently Airing', 'airing'],
  ['Finished Airing', 'finished'],
  ['Not yet aired', 'not-yet-aired'],
  ['finished', 'finished'],
  ['FINISHED', 'finished'],
  ['Finished', 'finished'],
  ['currently_publishing', 'publishing'],
  ['RELEASING', 'publishing'],
  ['on_hiatus', 'on-hiatus'],
  ['discontinued', 'discontinued'],
  ['CANCELLED', 'discontinued'],
] as const

describe('normalizeStatus', () => {
  it.each(RAW_STATUSES)('maps %j to %j', (raw, expected) => {
    expect(normalizeStatus(raw)).toBe(expected)
  })

  it('ignores case, underscores, hyphens and extra spaces', () => {
    expect(normalizeStatus('  CURRENTLY   airing ')).toBe('airing')
    expect(normalizeStatus('not-yet-aired')).toBe('not-yet-aired')
    expect(normalizeStatus('On-Hiatus')).toBe('on-hiatus')
  })

  it.each([null, undefined, '', '   ', 'Unknown', 'paused'])(
    'returns undefined for %j',
    (raw) => {
      expect(normalizeStatus(raw)).toBeUndefined()
    }
  )
})

describe('getStatusLabel', () => {
  it.each([
    ['airing', 'Airing'],
    ['finished', 'Finished'],
    ['not-yet-aired', 'Not yet aired'],
    ['publishing', 'Publishing'],
    ['on-hiatus', 'On hiatus'],
    ['discontinued', 'Discontinued'],
  ] as const)('labels %j as %j', (status, label) => {
    expect(getStatusLabel(status)).toBe(label)
  })
})

describe('getStatusChipParts', () => {
  it.each([
    ['Currently Airing', 'airing', 'Airing', 'success', 'dot'],
    ['Finished Airing', 'finished', 'Finished', 'accent', 'dot'],
    ['Not yet aired', 'not-yet-aired', 'Not yet aired', 'warning', 'dot'],
    ['RELEASING', 'publishing', 'Publishing', 'success', 'dot'],
    ['on_hiatus', 'on-hiatus', 'On hiatus', 'warning', 'ring'],
    ['CANCELLED', 'discontinued', 'Discontinued', 'danger', 'cross'],
  ] as const)('describes %j', (raw, status, label, tone, mark) => {
    expect(getStatusChipParts(raw)).toEqual({ status, label, tone, mark })
  })

  it.each([null, undefined, 'Unknown'])('returns undefined for %j', (raw) => {
    expect(getStatusChipParts(raw)).toBeUndefined()
  })
})

describe('getStatusMarkClass', () => {
  it('combines the mark shape with its tone and the airing halo', () => {
    const parts = getStatusChipParts('Currently Airing')
    if (!parts) throw new TypeError('expected chip parts')
    const markClass = getStatusMarkClass(parts)
    expect(markClass).toContain(STATUS_CHIP_CLASSES.mark.dot)
    expect(markClass).toContain('bg-success')
    expect(markClass).toContain(STATUS_CHIP_CLASSES.halo)
  })

  it('draws a hollow ring for a paused title and no halo', () => {
    const parts = getStatusChipParts('on_hiatus')
    if (!parts) throw new TypeError('expected chip parts')
    const markClass = getStatusMarkClass(parts)
    expect(markClass).toContain('border-warning')
    expect(markClass).not.toContain(STATUS_CHIP_CLASSES.halo)
  })

  it('tints the cross glyph for a discontinued title', () => {
    const parts = getStatusChipParts('discontinued')
    if (!parts) throw new TypeError('expected chip parts')
    expect(getStatusMarkClass(parts)).toContain('text-danger')
  })
})
