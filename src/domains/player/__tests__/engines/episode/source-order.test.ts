import {
  formatSourceLabel,
  resolveInitialAudio,
  sortSourcesByPriority,
} from '@player/engines/episode/source-order'
import { describe, expect, it } from 'vitest'
import { hlsSource } from '../../helpers/episode'

describe('source order', () => {
  it('sorts ascending by priority and breaks ties by id', () => {
    const sorted = sortSourcesByPriority([
      { ...hlsSource, id: '3', priority: 20 },
      { ...hlsSource, id: '2', priority: 10 },
      { ...hlsSource, id: '1', priority: 10 },
    ])
    expect(sorted.map((s) => s.id)).toEqual(['1', '2', '3'])
  })

  it('prefers sub, then dub, then null', () => {
    expect(resolveInitialAudio({ sub: [hlsSource], dub: [hlsSource] })).toBe(
      'sub'
    )
    expect(resolveInitialAudio({ sub: [], dub: [hlsSource] })).toBe('dub')
    expect(resolveInitialAudio({ sub: [], dub: [] })).toBeNull()
  })

  it('labels by server name, falling back to the provider', () => {
    expect(formatSourceLabel(hlsSource)).toBe('Kiwi (1080p)')
    expect(
      formatSourceLabel({ ...hlsSource, serverName: null, quality: null })
    ).toBe('sun')
  })
})
