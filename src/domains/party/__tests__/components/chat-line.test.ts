import { mergeEntries } from '@party/components/ChatTab/ChatLine'
import { describe, expect, it } from 'vitest'

describe('mergeEntries', () => {
  it('puts what happened between the messages, by time', () => {
    const said = (id: string, sentAt: number) => ({
      id,
      sentAt,
      text: id,
      userId: 'mika',
      name: 'Mika',
    })
    const merged = mergeEntries([said('a', 1), said('b', 3)] as never, [
      { id: 'added', text: 'Mika added Killing Magic', sentAt: 2 },
    ])
    expect(merged.map(({ id }) => id)).toEqual(['a', 'added', 'b'])
  })
})
