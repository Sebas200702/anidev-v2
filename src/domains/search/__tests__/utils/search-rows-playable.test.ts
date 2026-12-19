/**
 * Music rows of songs with no audio: visible, not playable.
 *
 * @module domains/search/__tests__/utils/search-rows-playable
 */
import { toMusicRow } from '@search/utils/search-rows/media'
import { describe, expect, it } from 'vitest'

const raw = {
  id: 7,
  title: 'Mastermind',
  typeCode: 'ED',
  audioUrl: '/media/music/7/audio',
  coverUrl: '/media/music/7/cover',
}

describe('toMusicRow — playable flag', () => {
  it('drops the audio of a song with no theme version', () => {
    const row = toMusicRow({ ...raw, isPlayable: false })
    expect(row?.audioUrl).toBeUndefined()
    expect(row?.isPlayable).toBe(false)
    expect(row?.href).toBe('/music/7/mastermind')
  })

  it('keeps the audio of a playable song', () => {
    const row = toMusicRow({ ...raw, isPlayable: true })
    expect(row?.audioUrl).toBe('/media/music/7/audio')
    expect(row?.isPlayable).toBeUndefined()
  })
})
