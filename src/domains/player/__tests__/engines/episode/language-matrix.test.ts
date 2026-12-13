/**
 * Unit tests for the mode × audio × subtitle language matrix (E3, E4).
 *
 * @module domains/player/__tests__/engines/episode
 */
import { describe, expect, it } from 'vitest'
import type { PlaybackLanguageOption } from '@player/engines/episode/languages'
import { buildLanguageMatrix, pickMode } from '@player/engines/episode/matrix'

const option = (
  kind: PlaybackLanguageOption['kind'],
  language: string,
  label = language
): PlaybackLanguageOption => ({ kind, language, label, sources: ['1.a.sub'] })

const FULL = [
  option('sub', 'es', 'Español'),
  option('sub', 'en', 'English'),
  option('hardsub', 'es', 'Español'),
  option('dub', 'en', 'English'),
  option('dub', 'es-419', 'Español latino'),
]
const ORIGINAL = 'Japanese'

const build = (
  languages: PlaybackLanguageOption[],
  selected: string | null,
  isSubtitleOff = false
) =>
  buildLanguageMatrix({
    languages,
    selectedKey: selected,
    isSubtitleOff,
    originalLabel: ORIGINAL,
  })

describe('buildLanguageMatrix', () => {
  it('enables only the modes the episode has, with a plain reason', () => {
    const matrix = build([option('sub', 'es')], 'sub:es')
    expect(matrix.modes.map((m) => [m.mode, m.isEnabled])).toEqual([
      ['sub', true],
      ['hardsub', false],
      ['dub', false],
    ])
    expect(matrix.modes[1]?.reason).toBe('No hardsub in this episode.')
    expect(matrix.modes[2]?.reason).toBe('No dub in this episode.')
    expect(matrix.note).toBe('No hardsub in this episode.')
  })

  it('in SUB mode the original audio is checked and dubs need DUB mode', () => {
    const { audios } = build(FULL, 'sub:es')
    expect(audios[0]).toMatchObject({
      label: 'Japanese (original)',
      isChecked: true,
      isEnabled: true,
    })
    const dub = audios.find((a) => a.label === 'English')
    expect(dub).toMatchObject({ isEnabled: false, reason: 'Requires DUB mode' })
  })

  it('lists soft subtitles with Desactivados and checks the selected one', () => {
    const { subtitles } = build(FULL, 'sub:es')
    expect(subtitles.map((s) => [s.label, s.isChecked])).toEqual([
      ['Desactivados', false],
      ['Español', true],
      ['English', false],
    ])
    expect(subtitles[2]?.key).toBe('sub:en')
  })

  it('checks Desactivados when the viewer turned the track off', () => {
    const { subtitles } = build(FULL, 'sub:es', true)
    expect(subtitles[0]).toMatchObject({ isChecked: true, isOff: true })
    expect(subtitles[1]?.isChecked).toBe(false)
  })

  it('hardsub cannot turn subtitles off', () => {
    const { subtitles } = build(FULL, 'hardsub:es')
    expect(subtitles[0]).toMatchObject({
      isEnabled: false,
      reason: 'Subtitles are built into the video',
    })
    expect(subtitles[1]).toMatchObject({ key: 'hardsub:es', isChecked: true })
  })

  it('DUB mode offers the dub languages and disables the rest', () => {
    const { audios, subtitles } = build(FULL, 'dub:en')
    expect(audios.map((a) => [a.label, a.isEnabled, a.isChecked])).toEqual([
      ['Japanese (original)', false, false],
      ['English', true, true],
      ['Español latino', true, false],
    ])
    expect(audios[0]?.reason).toBe('Requires SUB or HARDSUB mode')
    expect(subtitles).toHaveLength(1)
    expect(subtitles[0]).toMatchObject({
      isEnabled: false,
      reason: 'The dub has no subtitles',
    })
  })
})

describe('pickMode', () => {
  it('keeps the language when the new mode has it, else the first option', () => {
    expect(pickMode(FULL, 'sub:es', 'hardsub')).toBe('hardsub:es')
    expect(pickMode(FULL, 'sub:es', 'dub')).toBe('dub:en')
    expect(pickMode(FULL, 'dub:en', 'sub')).toBe('sub:en')
  })

  it('returns undefined for a mode with no option', () => {
    expect(pickMode([option('sub', 'es')], 'sub:es', 'dub')).toBeUndefined()
  })
})
