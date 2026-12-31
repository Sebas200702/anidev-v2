import { describe, expect, it } from 'vitest'
import { buildStoryInput } from '@news/utils/story-input'
import { templateDraft } from '@news/utils/news-template'
import { signal } from './story-material'

const told = (about: string[], title: string) =>
  signal({
    title,
    facts: {
      language: 'en',
      labelled: true,
      events: ['death'],
      eventWork: 'Hideshi Hino',
      about,
    },
  })

const material = {
  type: 'obituary' as const,
  entries: [],
  signals: [
    told(
      ['died|2026-12-21', 'age|80'],
      'Horror Manga Creator Hideshi Hino Dies at 80'
    ),
    told(
      ['knownFor|Zouroku no Kibyou', 'knownFor|Jigokuhen'],
      'Horror Manga Creator Hideshi Hino Dies at 80'
    ),
  ],
}

describe('the plain draft of a death', () => {
  it('tells what the signals give', () => {
    const draft = templateDraft(buildStoryInput(material))
    const body = JSON.stringify([draft?.standfirst, draft?.body])

    expect(body).toContain('Hideshi Hino was a horror manga creator')
    expect(body).toContain('December 21, 2026')
    expect(body).toContain('80 years old')
    expect(body).toContain('Zouroku no Kibyou and Jigokuhen')
  })
})
