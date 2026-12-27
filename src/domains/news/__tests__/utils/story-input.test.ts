import { describe, expect, it } from 'vitest'
import { buildStoryInput } from '@news/utils/story-input'
import { material, signal } from './story-material'

const texts = (items: { text: string }[]) => items.map((item) => item.text)

describe('buildStoryInput', () => {
  it('numbers facts and catalog facts and names the sources', () => {
    const { input } = buildStoryInput(material())

    expect(input.language).toBe('en')
    expect(input.storyType).toBe('date')
    expect(input.facts.map((f) => f.id)).toEqual(['f1', 'f2'])
    expect(input.sources).toEqual([])
    expect(texts(input.facts)).toContain(
      'The news: Sousou no Frieren premieres on January 15, 2027.'
    )
  })

  it('merges equal facts of several sources', () => {
    const facts = {
      labelled: true,
      events: ['trailer'],
      eventWork: 'X',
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
    const staff = texts(built.input.facts).filter((t) => /staff/i.test(t))

    expect(staff).toEqual(['Also new: staff: Director: Keiichiro Saito.'])
    expect(built.conflicts).toEqual([])
    expect(built.sourceNames).toEqual(['Anime News Network', 'MyAnimeList'])
    // No outlet reaches the writer.
    expect(built.input.sources).toEqual([])
  })

  it('takes neither side of a disagreement and flags both', () => {
    const built = buildStoryInput(
      material({
        signals: [
          signal({
            facts: {
              labelled: true,
              events: ['trailer'],
              eventWork: 'X',
              dated: ['premiere|2027-01-15|X'],
              staff: ['Director: Ann Lee'],
            },
          }),
          signal({
            sourceName: 'MyAnimeList',
            facts: {
              labelled: true,
              events: ['trailer'],
              eventWork: 'X',
              dated: ['premiere|2027-04-02|X'],
              staff: ['Director: Bo Kim'],
            },
          }),
        ],
      })
    )

    expect(texts(built.input.facts).join()).not.toMatch(/date|staff/i)
    expect(built.conflicts).toHaveLength(2)
    expect(built.conflicts.join(' ')).toContain('MyAnimeList')
    expect(built.conflicts.join(' ')).toMatch(/January 15, 2027.*April 2, 2027/)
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
