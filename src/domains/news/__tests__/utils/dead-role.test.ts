import { describe, expect, it } from 'vitest'
import { deadInText, givesDeadRole } from '@news/utils/deceased'

const pages = [
  'Emi Oka, the new voice of Vera Lind, succeeds the late Rumi Tanabe.',
  'The film is directed by the late Ken Abe as his last work.',
]

describe('givesDeadRole', () => {
  it.each([
    'Rumi Tanabe, who voiced Vera Lind for decades, is the new voice of the character.',
    'Rumi Tanabe returns as Vera Lind.',
    'Ken Abe directs the film.',
  ])('is cut: %s', (text) => {
    expect(givesDeadRole(text, pages)).toBe(true)
  })

  it.each([
    'Emi Oka succeeds Rumi Tanabe as the voice of Vera Lind.',
    'Emi Oka is the new voice of Vera Lind.',
    'The film is directed by the late Ken Abe.',
  ])('stays: %s', (text) => {
    expect(givesDeadRole(text, pages)).toBe(false)
  })
})

describe('deadInText', () => {
  const dead = ['Ken Abe', 'Rumi Tanabe']

  it('forgets whom the text neither names nor leaves a role of', () => {
    expect(deadInText(dead, 'Ren Ito joins the cast.', pages)).toEqual([])
  })

  it('keeps whom the text names', () => {
    expect(deadInText(dead, 'Ken Abe made the film.', pages)).toEqual([
      'Ken Abe',
    ])
  })

  it('keeps a role left open, and says so', () => {
    const [name] = deadInText(dead, 'Emi Oka voices Vera Lind.', pages)

    expect(name).toContain('Rumi Tanabe (not named')
  })
})
