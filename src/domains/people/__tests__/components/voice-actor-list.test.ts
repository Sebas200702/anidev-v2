import { describe, expect, it } from 'vitest'
import { listVoiceActors } from '@people/components/voice-actors/helpers'

const actor = (staffId: number) => ({
  staffId,
  name: `Actor ${staffId}`,
  imageUrl: '/x',
})

describe('listVoiceActors', () => {
  it('lists every language in picker order, Japanese first', () => {
    const list = listVoiceActors([
      { language: 'English', actors: [actor(2), actor(3)] },
      { language: 'Japanese', actors: [actor(1)] },
      { language: 'Portuguese (BR)', actors: [actor(4)] },
    ])
    expect(
      list.map(({ staffId, languageId }) => [staffId, languageId])
    ).toEqual([
      [1, 'japanese'],
      [2, 'english'],
      [3, 'english'],
      [4, 'portuguese-br'],
    ])
    expect(list[3].language).toBe('Portuguese (BR)')
  })

  it('returns nothing without voice actors', () => {
    expect(listVoiceActors([])).toEqual([])
  })
})
