import { describe, expect, it } from 'vitest'
import {
  pickAccent,
  pickTheme,
  removeTheme,
  saveTheme,
} from '@user/components/onboarding-theme/helpers'
import { DEFAULT_APPEARANCE, type Theme } from '@utils/theme'

const draft: Theme = {
  id: '',
  name: '  ',
  hue: 190,
  intensity: 60,
  accent: '#46e5d3',
}

describe('theme choices', () => {
  it('drops the chosen accent when the theme changes', () => {
    const blue = pickAccent(DEFAULT_APPEARANCE, '#f4c430')
    expect(blue.accent).toBe('#f4c430')
    expect(pickTheme(blue, 'sakura')).toEqual({
      ...DEFAULT_APPEARANCE,
      themeId: 'sakura',
    })
  })

  it('creates, edits and deletes a theme', () => {
    const created = saveTheme(DEFAULT_APPEARANCE, draft, 'c1')
    expect(created.themeId).toBe('c1')
    expect(created.customThemes).toEqual([
      { ...draft, id: 'c1', name: 'My theme' },
    ])

    const edited = saveTheme(
      created,
      { ...draft, id: 'c1', name: 'Lagoon' },
      'c2'
    )
    expect(edited.customThemes.map(({ id, name }) => [id, name])).toEqual([
      ['c1', 'Lagoon'],
    ])

    expect(removeTheme(edited, 'c1')).toEqual(DEFAULT_APPEARANCE)
  })
})
