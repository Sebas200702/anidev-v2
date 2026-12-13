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
const ORIGINAL = 'Japonés'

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
    expect(matrix.modes[1]?.reason).toBe('Sin hardsub en este episodio.')
    expect(matrix.modes[2]?.reason).toBe('Sin doblaje en este episodio.')
    expect(matrix.note).toBe('Sin hardsub en este episodio.')
  })

  it('in SUB mode the original audio is checked and dubs need DUB mode', () => {
    const { audios } = build(FULL, 'sub:es')
    expect(audios[0]).toMatchObject({
      label: 'Japonés (original)',
      isChecked: true,
      isEnabled: true,
    })
    const dub = audios.find((a) => a.label === 'English')
    expect(dub).toMatchObject({ isEnabled: false, reason: 'Requiere modo DUB' })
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
      reason: 'Los subtítulos están integrados en el video',
    })
    expect(subtitles[1]).toMatchObject({ key: 'hardsub:es', isChecked: true })
  })

  it('DUB mode offers the dub languages and disables the rest', () => {
    const { audios, subtitles } = build(FULL, 'dub:en')
    expect(audios.map((a) => [a.label, a.isEnabled, a.isChecked])).toEqual([
      ['Japonés (original)', false, false],
      ['English', true, true],
      ['Español latino', true, false],
    ])
    expect(audios[0]?.reason).toBe('Requiere modo SUB o HARDSUB')
    expect(subtitles).toHaveLength(1)
    expect(subtitles[0]).toMatchObject({
      isEnabled: false,
      reason: 'El doblaje no incluye subtítulos',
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
