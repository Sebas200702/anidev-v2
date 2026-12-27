import { describe, expect, it } from 'vitest'
import { buildStoryInput } from '@news/utils/story-input'
import { animeEntry, material, signal } from './story-material'

const texts = (items: { text: string }[]) => items.map((item) => item.text)

describe('buildStoryInput safety', () => {
  it('drops free text the facts contract does not have', () => {
    const { input, trailerId } = buildStoryInput(
      material({
        signals: [
          signal({
            facts: {
              labelled: true,
              events: ['trailer'],
              eventWork: 'X',
              summary: 'A whole paragraph of the source',
              cast: ['he said it is the best show ever made'],
              dates: ['soon'],
              dated: ['premiere|soon|X', 'gossip|2027|X', 'premiere|2027|<b>'],
              trailerUrl: 'https://evil.test/watch?v=abcdefghijk',
              officialSite: 'https://frieren.jp',
              malIds: ['anime:1'],
              candidates: ['anime:2'],
            },
          }),
        ],
        entries: [],
      })
    )

    expect(texts(input.facts)).toEqual([
      'The news: A trailer or promotional video of X was published.',
    ])
    expect(trailerId).toBeNull()
  })

  it('reads the trailer as a fact without its address', () => {
    const { input, trailerId } = buildStoryInput(
      material({
        signals: [
          signal({
            facts: {
              labelled: true,
              events: ['trailer'],
              eventWork: 'X',
              trailerUrl: 'https://www.youtube.com/watch?v=abcDEF_-123',
            },
          }),
        ],
      })
    )

    expect(trailerId).toBe('abcDEF_-123')
    expect(texts(input.facts)).toContain(
      'The news: A trailer or promotional video of X was published.'
    )
    expect(JSON.stringify(input)).not.toContain('youtube')
  })

  it('takes its subject from a confident, visible link', () => {
    const { input, subject } = buildStoryInput(
      material({
        entries: [
          animeEntry({ confidence: 0.75, data: { title: 'Doubtful' } }),
          animeEntry({ id: 2, data: null }),
          animeEntry({ id: 3, isMain: true }),
          animeEntry({ id: 4, data: { title: 'Second' } }),
          animeEntry({ id: 5, data: { title: 'Third' } }),
        ],
      })
    )

    expect(JSON.stringify(input)).not.toMatch(/Doubtful|Second|synopsis/i)
    expect(subject).toBe('Sousou no Frieren')
  })

  it('lets no markup or control character through', () => {
    const { input } = buildStoryInput(
      material({
        signals: [
          signal({
            title: 'Big <b>news</b>\u0007\u200b today',
            facts: {
              labelled: true,
              staff: ['Director: A<script>'],
              titles: ['<i>X</i>'],
            },
          }),
        ],
        entries: [],
      })
    )

    expect(JSON.stringify(input)).not.toMatch(/Big|news|<|script/)
  })
})
