import { describe, expect, it } from 'vitest'
import { newsDrawing } from '@news/utils/news-drawing'
import { displayName } from '@news/utils/news-subject-name'

describe('news drawing', () => {
  it('keeps a death and an interview sober, outside the industry one', () => {
    expect(newsDrawing('obituary')).toEqual({
      scene: 'terms',
      label: 'In memory',
    })
    expect(newsDrawing('interview', 'manga').label).toBe('Interview')
    expect(newsDrawing('industry')).toEqual({
      scene: 'booth',
      label: 'Industry',
    })
  })

  it('prefers the English title where text is not swapped', () => {
    expect(displayName({ name: 'Hotaru', titleEnglish: 'Firefly' })).toBe(
      'Firefly'
    )
    expect(displayName({ name: 'Hotaru', titleEnglish: null })).toBe('Hotaru')
  })
})
