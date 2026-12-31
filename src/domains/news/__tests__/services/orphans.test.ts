import { describe, expect, it } from 'vitest'
import { isOrphan, joinStray, unlinked } from '@news/services/composer/orphans'

describe('what a cut leaves behind', () => {
  it.each([
    'All staff members had previously worked on the series.',
    'These songs were released in July.',
    'The two return to the studio.',
    'They worked on the first season.',
  ])('is an orphan right after it: %s', (text) => {
    expect(isOrphan(text, true, [], [])).toBe(true)
    expect(isOrphan(text, false, [], [])).toBe(false)
  })

  it('is one further down, when nobody else names its songs', () => {
    const text = 'Both songs were released in July.'
    const song = 'The Bar performs the song "Night Bus".'
    expect(isOrphan(text, false, [song], ['Emi Oka joins.'])).toBe(true)
    expect(isOrphan(text, false, ['Emi Oka joins.'], [song])).toBe(false)
    expect(isOrphan(text, false, [song], [song])).toBe(false)
  })

  it.each([
    'The series streams on Crunchyroll.',
    'All episodes stream on Crunchyroll.',
    'Emi Oka stars as Sanae.',
  ])('is none when it reads by itself: %s', (text) => {
    expect(isOrphan(text, true, [], [])).toBe(false)
  })

  it.each([
    ['Crunchyroll has also streamed it.', 'Crunchyroll has streamed it.'],
    ['Also, the anime has a song.', 'The anime has a song.'],
    ['It is not only a film but also a show.', null],
  ])('loses its "also": %s', (text, left) => {
    expect(unlinked(text)).toBe(left ?? text)
  })
})

describe('a paragraph of one stray sentence', () => {
  const join = (parts: string[], ...stray: string[]) =>
    joinStray(
      parts,
      (part) => stray.includes(part),
      (a, b) => `${a} ${b}`
    )

  it('joins the one before, or the one after when it opens', () => {
    expect(join(['A.', 'b.', 'C.'], 'b.')).toEqual(['A. b.', 'C.'])
    expect(join(['a.', 'B.', 'C.'], 'a.')).toEqual(['a. B.', 'C.'])
  })

  it('stays when it was written so', () => {
    expect(join(['A.', 'B.'])).toEqual(['A.', 'B.'])
  })
})
