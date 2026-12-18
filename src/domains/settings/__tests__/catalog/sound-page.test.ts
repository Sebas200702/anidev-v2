/**
 * The Sound page: volumes, normalizer, equalizer and what is left of songs.
 *
 * @module domains/settings/__tests__/catalog/sound-page
 */
import { DEFAULT_AUDIO } from '@player/default-extras'
import { findSettingsPage, SETTINGS_CATEGORIES } from '@settings/catalog'
import type { Setting } from '@settings/catalog'
import { describe, expect, it } from 'vitest'

const found = findSettingsPage('sound')
const page = found?.page
const rows: Setting[] = page?.blocks.flatMap(({ settings }) => settings) ?? []
const row = (label: string) => {
  const setting = rows.find((item) => item.label === label)
  if (!setting) throw new Error(`no row ${label}`)
  return setting
}

describe('Sound', () => {
  it('is under Player and shows the equalizer curve', () => {
    expect(found?.category.title).toBe('Player')
    expect(page?.preview).toBe('sound')
    expect(
      SETTINGS_CATEGORIES.find(({ title }) => title === 'Music')?.pages.map(
        ({ slug }) => slug
      )
    ).not.toContain('sound')
  })

  it('has the blocks in order', () => {
    expect(page?.blocks.map(({ title }) => title)).toEqual([
      'Volume',
      'Equalizer',
      'More',
      'Songs',
    ])
  })

  it('has four volumes from 0 to 150 % in steps of 5, 100 % by default', () => {
    for (const label of ['General', 'Music', 'Anime', 'Trailers']) {
      const setting = row(label)
      expect(setting.path).toMatch(/^player\.audio\.volume\./)
      expect(setting.control).toMatchObject({
        kind: 'range',
        min: 0,
        max: 150,
        step: 5,
        unit: '%',
      })
      expect(setting.fallback).toBe(100)
    }
  })

  it('says trailers cannot go over 100 %', () => {
    expect(row('Trailers').hint).toContain('100 %')
  })

  it('has the volume normalizer on by default, in place of the old row', () => {
    expect(row('Volume normalizer')).toMatchObject({
      path: 'player.audio.normalize',
      fallback: true,
    })
    expect(rows.some(({ path }) => path === 'music.normalize')).toBe(false)
  })

  it('has the eight profiles, flat first', () => {
    const control = row('Profile').control
    const labels =
      'options' in control ? control.options.map(({ label }) => label) : []
    expect(labels).toEqual([
      'Flat',
      'Bass boost',
      'Treble boost',
      'Vocals',
      'Night',
      'Cinema',
      'Loudness',
      'Custom',
    ])
    expect(row('Profile').fallback).toBe('flat')
  })

  it('has the preamp and ten bands of ±12 dB', () => {
    expect(row('Preamp').control).toMatchObject({
      min: -12,
      max: 12,
      unit: 'dB',
    })
    const bands = rows.filter(({ path }) =>
      path.startsWith('player.audio.bands.')
    )
    expect(bands.map(({ label }) => label)).toEqual([
      '31 Hz',
      '62 Hz',
      '125 Hz',
      '250 Hz',
      '500 Hz',
      '1 kHz',
      '2 kHz',
      '4 kHz',
      '8 kHz',
      '16 kHz',
    ])
    for (const band of bands) {
      expect(band.control).toMatchObject({ min: -12, max: 12, step: 1 })
      expect(band.fallback).toBe(0)
    }
  })

  it('has night mode, dialogue boost, balance and mono', () => {
    expect(row('Night mode').fallback).toBe(DEFAULT_AUDIO.isNightMode)
    expect(row('Dialogue boost').fallback).toBe(false)
    expect(row('Balance').control).toMatchObject({ min: -100, max: 100 })
    expect(row('Mono').path).toBe('player.audio.isMono')
  })

  it('keeps crossfade and openings and endings', () => {
    expect(row('Crossfade').path).toBe('player.crossfadeSeconds')
    expect(row('Openings and endings play the').path).toBe('music.mode')
  })
})
