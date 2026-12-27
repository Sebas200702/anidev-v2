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

    expect(input.facts).toHaveLength(1)
    expect(trailerId).toBeNull()
  })

  it('reads the trailer as a fact without its address', () => {
    const { input, trailerId } = buildStoryInput(
      material({
        signals: [
          signal({
            facts: {
              trailerUrl: 'https://www.youtube.com/watch?v=abcDEF_-123',
            },
          }),
        ],
      })
    )

    expect(trailerId).toBe('abcDEF_-123')
    expect(texts(input.facts)).toContain('A trailer video was published.')
    expect(JSON.stringify(input)).not.toContain('youtube')
  })

  it('takes catalog facts from confident, visible links only', () => {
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
    const catalog = texts(input.catalog).join(' ')

    expect(catalog).toContain('Sousou no Frieren')
    expect(catalog).toContain('Second')
    expect(catalog).not.toMatch(/Doubtful|Third|synopsis/i)
    expect(subject).toBe('Sousou no Frieren')
  })

  it('lets no markup or control character through', () => {
    const { input } = buildStoryInput(
      material({
        signals: [
          signal({
            title: 'Big <b>news</b>\u0007\u200b today',
            facts: { staff: ['Director: A<script>'], titles: ['<i>X</i>'] },
          }),
        ],
        entries: [],
      })
    )

    expect(texts(input.facts)).toHaveLength(1)
    expect(texts(input.facts)[0]).toContain('Big news today')
  })
})
