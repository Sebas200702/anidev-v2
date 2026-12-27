import { describe, expect, it } from 'vitest'
import { buildStoryInput } from '@news/utils/story-input'
import { material, signal } from './story-material'

const texts = (items: { text: string }[]) => items.map((item) => item.text)

describe('buildStoryInput', () => {
  it('numbers facts and catalog facts and names the sources', () => {
    const { input } = buildStoryInput(material())

    expect(input.language).toBe('en')
    expect(input.storyType).toBe('date')
    expect(input.facts.map((f) => f.id)).toEqual(['f1', 'f2', 'f3', 'f4'])
    expect(input.catalog[0].id).toBe('c1')
    expect(input.sources).toEqual([])
    expect(texts(input.facts)).toContain(
      'Premiere date (Sousou no Frieren): January 15, 2027.'
    )
  })

  it('passes a headline once, marked as a headline', () => {
    const { input } = buildStoryInput(
      material({
        signals: [
          signal({ title: 'First headline' }),
          signal({ sourceName: 'MyAnimeList', title: 'Second headline' }),
        ],
      })
    )
    const headlines = texts(input.facts).filter((t) =>
      t.startsWith('Headline of')
    )

    expect(headlines).toHaveLength(1)
    expect(headlines[0]).toMatch(/^Headline of .*never copy.*First headline/)
    expect(texts(input.facts).join(' ')).not.toContain('Second headline')
  })

  it('merges equal facts of several sources', () => {
    const facts = {
      dates: ['2027-01-15'],
      datePrecisions: ['day'],
      staff: ['Director: Keiichiro Saito'],
    }
    const built = buildStoryInput(
      material({
        signals: [
          signal({ facts }),
          signal({
            sourceName: 'MyAnimeList',
            facts: { ...facts, staff: ['director: keiichiro saito'] },
          }),
        ],
      })
    )
    const staff = texts(built.input.facts).filter((t) => t.startsWith('Staff'))

    expect(staff).toEqual(['Staff credit: Director: Keiichiro Saito.'])
    expect(built.conflicts).toEqual([])
    expect(built.sourceNames).toEqual(['Anime News Network', 'MyAnimeList'])
    // No outlet reaches the writer.
    expect(built.input.sources).toEqual([])
  })

  it('keeps both sides of a disagreement and flags it', () => {
    const built = buildStoryInput(
      material({
        signals: [
          signal({
            facts: {
              dated: ['premiere|2027-01-15|X'],
              staff: ['Director: Ann Lee'],
            },
          }),
          signal({
            sourceName: 'MyAnimeList',
            facts: {
              dated: ['premiere|2027-04-02|X'],
              staff: ['Director: Bo Kim'],
            },
          }),
        ],
      })
    )

    expect(texts(built.input.facts)).toEqual(
      expect.arrayContaining([
        'Premiere date (X): January 15, 2027.',
        'Premiere date (X): April 2, 2027.',
        'Staff credit: Director: Ann Lee.',
        'Staff credit: Director: Bo Kim.',
      ])
    )
    expect(built.conflicts).toHaveLength(2)
    expect(built.conflicts.join(' ')).toContain('MyAnimeList')
  })

  it('does not flag a date that only says more', () => {
    const built = buildStoryInput(
      material({
        signals: [
          signal({ facts: { dated: ['premiere|2027-winter|X'] } }),
          signal({
            sourceName: 'MyAnimeList',
            facts: { dated: ['premiere|2027-01-15|X'] },
          }),
        ],
      })
    )
    expect(built.conflicts).toEqual([])
  })
})
