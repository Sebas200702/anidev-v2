// @vitest-environment happy-dom
import type { DEFAULT_AUDIO } from '@player/default-extras'
import { PRESET_BANDS } from '@player/engines/audio-chain/bands'
import { writeAudioRow } from '@settings/components/setting-row/audio-rows'
import { resetRow, storeRow } from '@settings/components/setting-row/script'
import { readSetting, writeSetting } from '@settings/utils/settings-store'
import { beforeEach, describe, expect, it } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'

beforeEach(() => installMemoryStorage())

const stored = () => readSetting('player.audio') as typeof DEFAULT_AUDIO

describe('writeAudioRow', () => {
  it('leaves the other rows to the usual way', () => {
    expect(writeAudioRow('player.audio.preamp', 3)).toBe(false)
    expect(readSetting('player.audio')).toBeUndefined()
  })

  it('stores the bands of a profile', () => {
    expect(writeAudioRow('player.audio.profile', 'bass')).toBe(true)
    expect(stored().profile).toBe('bass')
    expect(stored().bands).toEqual(PRESET_BANDS.bass)
  })

  it('makes it Custom when a band moves, from the bands that were shown', () => {
    writeAudioRow('player.audio.profile', 'bass')
    writeAudioRow('player.audio.bands.f1k', 4)
    expect(stored().profile).toBe('custom')
    expect(stored().bands).toEqual({ ...PRESET_BANDS.bass, f1k: 4 })
    expect(stored().custom).toEqual(stored().bands)
  })

  it('keeps the custom bands while another profile is chosen, and brings them back', () => {
    writeAudioRow('player.audio.bands.f62', -3)
    writeAudioRow('player.audio.profile', 'treble')
    expect(stored().bands).toEqual(PRESET_BANDS.treble)
    expect(stored().custom.f62).toBe(-3)
    writeAudioRow('player.audio.profile', 'custom')
    expect(stored().bands.f62).toBe(-3)
  })

  it('keeps what else was stored for the audio', () => {
    writeSetting('player.audio.preamp', 5)
    writeAudioRow('player.audio.profile', 'cinema')
    expect(stored().preamp).toBe(5)
  })

  it('takes the old normalizer along until it moves', () => {
    writeSetting('music.normalize', false)
    writeAudioRow('player.audio.profile', 'night')
    expect(stored().normalize).toBe(false)
  })
})

describe('rows of the page', () => {
  const render = (setting: string, fallback: string, input: string) => {
    document.body.innerHTML = `<div data-setting="${setting}" data-kind="range" data-fallback="${fallback}">${input}</div>`
    return document.querySelector<HTMLElement>('[data-setting]') as HTMLElement
  }

  it('store a band through the equalizer rules', () => {
    const row = render(
      'player.audio.bands.f2k',
      '0',
      '<input type="range" min="-12" max="12" value="6">'
    )
    storeRow(row, row.querySelector('input') as HTMLInputElement)
    expect(stored().profile).toBe('custom')
    expect(stored().bands.f2k).toBe(6)
  })

  it('go back to their default through them too', () => {
    writeAudioRow('player.audio.bands.f2k', 6)
    const row = render('player.audio.bands.f2k', '0', '<input type="range">')
    resetRow(row)
    expect(stored().bands.f2k).toBe(0)
  })

  it('leave an ordinary row as it was', () => {
    const row = render(
      'player.audio.preamp',
      '0',
      '<input type="range" min="-12" max="12" value="2">'
    )
    storeRow(row, row.querySelector('input') as HTMLInputElement)
    expect(readSetting('player.audio.preamp')).toBe(2)
    resetRow(row)
    expect(readSetting('player.audio.preamp')).toBe(0)
  })
})
