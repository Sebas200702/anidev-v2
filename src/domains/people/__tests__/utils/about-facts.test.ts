import { describe, expect, it } from 'vitest'
import { parseAbout } from '@people/utils/about-facts'

describe('parseAbout', () => {
  it('turns Key: value lines into capitalized facts', () => {
    expect(parseAbout('Eyes: brown\nHair: black,')).toEqual({
      facts: [
        { label: 'Eyes', value: 'Brown' },
        { label: 'Hair', value: 'Black' },
      ],
      prose: '',
    })
  })

  it('keeps the biography apart from the facts', () => {
    const about =
      'Blood type: B\nHeight: 182 cm\n\nHe won an award.\n\nTwitter: @x'
    const { facts, prose } = parseAbout(about)
    expect(facts.map(({ label }) => label)).toEqual(['Blood type', 'Height'])
    expect(prose).toBe('He won an award.')
  })

  it('leaves sentences with a colon as prose', () => {
    const line =
      'Note that he said: this is a long sentence about something that happened'
    expect(parseAbout(line)).toEqual({ facts: [], prose: line })
  })

  it('reads AniList markup and drops spoilers', () => {
    const { facts, prose } = parseAbout(
      '__Height:__ 190 cm\n__Affiliations:__ ~!Secret!~\nSatoru is a sorcerer.'
    )
    expect(facts).toEqual([{ label: 'Height', value: '190 cm' }])
    expect(prose).toBe('Satoru is a sorcerer.')
  })

  it('keeps the first of a repeated label and handles no text', () => {
    expect(parseAbout('Age: 17\nAge: 18').facts).toEqual([
      { label: 'Age', value: '17' },
    ])
    expect(parseAbout(null)).toEqual({ facts: [], prose: '' })
  })
})
