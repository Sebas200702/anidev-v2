import { readView } from '@utils/list-size'
import { expect, it } from 'vitest'

it('reads size and title language from the cookie', () => {
  expect(readView('a=1; anidev-view=48.en')).toEqual({
    size: 48,
    titles: 'en',
    key: '48.en',
  })
  expect(readView('anidev-view=24.ja').key).toBe('24.ja')
})

it('reads anything else as the default view', () => {
  for (const header of [
    null,
    '',
    'anidev-view=100.fr',
    'anidev-view=24.romaji',
  ])
    expect(readView(header)).toEqual({ size: 24, titles: 'romaji', key: null })
})
