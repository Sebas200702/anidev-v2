import { describe, expect, it } from 'vitest'
import { newsDoubts } from '@news/utils/news-doubts'

describe('the second reading', () => {
  const input = {
    draft: {
      title: 'T',
      standfirst: 'S',
      body: [
        { type: 'paragraph', text: 'P' },
        { type: 'artwork', mediaId: 1, place: 'opening' },
      ],
      composedBy: 'model',
      checkFlags: [],
    },
    type: 'trailer',
    language: 'en',
    hasSureMain: true,
    isAdult: false,
    main: { isConfirmed: true, why: '', terms: [] },
    reading: { status: 'skipped' },
    isStillShown: true,
    hasFailed: false,
    isAutoOn: true,
    publishedToday: 0,
  } as Parameters<typeof newsDoubts>[0]

  it('holds an unread draft that nothing else holds', () => {
    expect(newsDoubts(input)).toEqual([{ code: 'no-reading' }])
    expect(newsDoubts({ ...input, hasSureMain: false })).toEqual([
      { code: 'no-reading' },
      { code: 'no-entry' },
    ])
  })
})
