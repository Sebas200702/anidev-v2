import { describe, expect, it } from 'vitest'
import { markQuotes } from '@news/utils/mark-quotes'

describe('markQuotes', () => {
  it('marks each doubted sentence once, in order, without case', () => {
    expect(markQuotes('One. Two. Three.', ['three', 'One.', 'absent'])).toEqual(
      [
        { text: 'One.', isMarked: true },
        { text: ' Two. ', isMarked: false },
        { text: 'Three', isMarked: true },
        { text: '.', isMarked: false },
      ]
    )
  })

  it('returns the text whole without quotes', () => {
    expect(markQuotes('One.', ['', 'zzz'])).toEqual([
      { text: 'One.', isMarked: false },
    ])
  })
})
