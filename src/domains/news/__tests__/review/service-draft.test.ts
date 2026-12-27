import { describe, expect, it } from 'vitest'
import { draftOf } from '@news/services/review/draft'
import { article, input } from './service-support'

const doubts = [{ code: 'no-entry' }, { code: 'no-artwork' }, { code: 'type' }]
const stored = { ...article, doubts } as never

const codes = (content: typeof input) =>
  draftOf(stored, content as never).doubts.map((doubt) => doubt.code)

describe('doubts a save answers', () => {
  it('drops the missing entry and artwork once chosen', () => {
    expect(codes({ ...input, opening: 4 })).toEqual(['type'])
  })

  it('keeps them while nothing is chosen', () => {
    const none = { ...input, entry: null }
    expect(codes(none as never)).toEqual(['no-entry', 'no-artwork', 'type'])
  })
})
