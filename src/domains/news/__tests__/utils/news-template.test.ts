import { describe, expect, it } from 'vitest'
import { newsBodySchema } from '@news/schemas'
import { buildStoryInput } from '@news/utils/story-input'
import { templateDraft } from '@news/utils/news-template'
import { material, signal } from './story-material'

describe('templateDraft', () => {
  it('writes the facts plainly, with the sources', () => {
    const draft = templateDraft(buildStoryInput(material()))

    expect(draft?.title).toBe('Sousou no Frieren: premiere date')
    const body = JSON.stringify(draft?.body)
    expect(body).toContain(
      'Premiere date (Sousou no Frieren): January 15, 2027.'
    )
    expect(body).toContain('Director: Keiichiro Saito')
    expect(body).toContain('Anime News Network')
    expect(body).not.toContain('Frieren sets a date')
    expect(newsBodySchema.safeParse(draft?.body).success).toBe(true)
  })

  it.each([
    ['no concrete fact', { signals: [signal({ facts: {} })] }],
    ['only a date', { signals: [signal({ facts: { dates: ['2027-01'] } })] }],
  ])('answers null with %s', (_name, over) => {
    expect(templateDraft(buildStoryInput(material(over)))).toBeNull()
  })
})
