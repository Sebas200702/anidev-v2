import { expect, it } from 'vitest'
import { material, signal } from '@news/__tests__/utils/story-material'
import { buildStoryInput, type CatalogContext } from '@news/utils/story-input'

const context: CatalogContext = {
  name: 'Shibou Yuugi',
  format: 'Light Novel',
  studios: [],
  source: null,
  sourceTitle: null,
  genres: [],
  themes: [],
  demographics: [],
  previous: [],
  announced: null,
  cast: [],
  staff: [],
  print: {
    authors: ['Yuushi Ukai'],
    magazine: 'MF Bunko J',
    volumes: 10,
    anime: [{ title: 'Shibou Yuugi TV', year: 2026 }],
  },
  holds: {
    status: 'finished',
    titles: [],
    cast: [],
    songs: [],
    trailerId: null,
  },
}

it('tells what our catalog holds of a novel, apart from the news', () => {
  const { input } = buildStoryInput(
    material({
      signals: [
        signal({
          facts: {
            labelled: true,
            events: ['ending'],
            eventWork: 'Shibou Yuugi',
            about: ['lastVolume|11'],
          },
        }),
      ],
      entries: [
        {
          type: 'manga',
          id: 1,
          confidence: 0.9,
          isMain: true,
          data: { title: 'Shibou Yuugi' },
          context,
        },
      ],
    })
  )
  expect(input.facts).toHaveLength(1)
  // Our volume count may be one behind: the news gives the last one.
  expect(input.catalog.map(({ text }) => text)).toEqual([
    'Type of Shibou Yuugi: Light Novel.',
    'Author of Shibou Yuugi: Yuushi Ukai.',
    'Magazine of Shibou Yuugi: MF Bunko J.',
    'Anime adaptation of Shibou Yuugi: Shibou Yuugi TV (2026).',
  ])
})
