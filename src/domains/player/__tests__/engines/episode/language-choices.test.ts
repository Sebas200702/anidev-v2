/**
 * Two choices only: audio (original or a dub) and subtitles bound to the
 * source — soft first, built-in (hardsub) after, none for a dub.
 *
 * @module domains/player/__tests__/engines/episode/language-choices
 */
import { buildLanguageChoices } from '@player/engines/episode/matrix'
import { describe, expect, it } from 'vitest'

const languages = [
  { kind: 'sub' as const, language: 'es', label: 'Español', sources: ['a'] },
  { kind: 'sub' as const, language: 'en', label: 'English', sources: ['a'] },
  {
    kind: 'hardsub' as const,
    language: 'es',
    label: 'Español',
    sources: ['c'],
  },
  {
    kind: 'hardsub' as const,
    language: 'pt',
    label: 'Português',
    sources: ['c'],
  },
  {
    kind: 'dub' as const,
    language: 'es-419',
    label: 'Español latino',
    sources: ['b'],
  },
]
const base = { languages, isSubtitleOff: false, originalLabel: 'Japonés' }

describe('buildLanguageChoices', () => {
  it('offers the original and every dub, all pickable', () => {
    const { audios } = buildLanguageChoices({ ...base, selectedKey: 'sub:en' })
    expect(
      audios.map(({ label, isEnabled, isChecked }) => [
        label,
        isEnabled,
        isChecked,
      ])
    ).toEqual([
      ['Japonés', true, true],
      ['Español latino', true, false],
    ])
    expect(audios[1]?.key).toBe('dub:es-419')
  })

  it('returns to the original keeping the subtitle language', () => {
    const { audios } = buildLanguageChoices({
      ...base,
      selectedKey: 'dub:es-419',
    })
    expect(audios[0]?.key).toBe('sub:es')
  })

  it('lists soft subtitles first, then built-in ones without a soft copy', () => {
    const { subtitles } = buildLanguageChoices({
      ...base,
      selectedKey: 'sub:en',
    })
    expect(subtitles.map(({ label }) => label)).toEqual([
      'Off',
      'Español',
      'English',
      'Português · built into the video',
    ])
    expect(subtitles.find(({ isChecked }) => isChecked)?.label).toBe('English')
    expect(subtitles.at(-1)?.key).toBe('hardsub:pt')
  })

  it('has no subtitles for a dub, and says why', () => {
    const { subtitles } = buildLanguageChoices({
      ...base,
      selectedKey: 'dub:es-419',
    })
    expect(subtitles).toEqual([
      expect.objectContaining({
        label: 'Off',
        isChecked: true,
        isEnabled: false,
        reason: 'The dub has no subtitles',
      }),
    ])
  })

  it('shows the built-in option the viewer picked by server, checked', () => {
    const { subtitles } = buildLanguageChoices({
      ...base,
      selectedKey: 'hardsub:es',
    })
    const checked = subtitles.find(({ isChecked }) => isChecked)
    expect(checked?.label).toBe('Español · built into the video')
    expect(checked?.key).toBe('hardsub:es')
  })

  it('shows what the room cannot mix, off and with the reason', () => {
    const { audios, subtitles } = buildLanguageChoices({
      ...base,
      selectedKey: 'sub:en',
      offKeys: ['dub:es-419', 'sub:es'],
    })
    expect(audios[1]).toMatchObject({
      isEnabled: false,
      reason: 'Different cut: it would drift from the room',
    })
    const spanish = subtitles.filter(({ label }) => label.startsWith('Español'))
    expect(spanish.map(({ isEnabled }) => isEnabled)).toEqual([false, true])
  })
})
