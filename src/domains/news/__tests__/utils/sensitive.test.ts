/** What nobody would review and may not publish, against plots and titles. */
import { describe, expect, it } from 'vitest'
import { animeEntry, material } from '@news/__tests__/utils/story-material'
import { buildStoryInput } from '@news/utils/story-input'
import { sensitiveIn } from '@news/utils/support/sensitive'

const told = (work: string, plot?: string) => {
  const built = buildStoryInput(material({ entries: [animeEntry()] }))
  const facts = plot ? [{ id: 'F1', text: `Plot: ${plot}` }] : []
  return { ...built, work, subject: work, input: { ...built.input, facts } }
}
const notebook = told(
  'Death Note',
  'A bright student finds a notebook that kills criminals, and a detective hunts the murderer through a war of wits.'
)

describe('news of somebody real', () => {
  it.each([
    'The director suffered a stroke and will take a break.',
    'The director was diagnosed with leukemia.',
    'The director underwent surgery after a heart attack.',
    'The director was stabbed in an arson attack.',
    'The director was arrested in Tokyo.',
    'Ken Abe is recovering in a hospital.',
    'Ken Abe has lymphoma.',
    'An accident at the studio delayed the episode.',
    'He died in December.',
    'Ken Abe put the manga on hiatus.',
    'A voice actor was killed by a student with a notebook.',
    'Ken Abe, a student of criminals, was accused of murder.',
  ])('is "%s"', (text) => {
    expect(sensitiveIn([text], notebook as never)).toBe(text)
  })

  it('is found in any sentence, and in a headline', () => {
    const text = 'The date is set. The author has cancer. A trailer is out.'
    expect(sensitiveIn([text], notebook as never)).toContain('cancer')
    const title = 'Death Note Author Hospitalized After Stroke'
    expect(sensitiveIn([title], notebook as never, [], true)).toBe(title)
  })

  it('is a plot no premise of ours tells', () => {
    const text = 'A student is killed by a detective with a notebook.'
    expect(sensitiveIn([text], told('Frieren') as never)).toBe(text)
  })
})

describe('nobody real', () => {
  it.each([
    'A student finds a notebook that kills criminals.',
    'The series follows a student whose notebook brings death to criminals.',
    'A detective hunts the murderer. He suspects the student of the murder of criminals.',
    'Death Note premieres in January.',
    'The war of the two kingdoms begins in January.',
    'The manga returns from hiatus.',
    'The brush strokes of the art are bold.',
    'The studio is in charge of the anime.',
  ])('is told by "%s"', (text) => {
    expect(sensitiveIn([text], notebook as never)).toBeNull()
  })

  it.each([
    'Ken Abe directed "Angels of Death" and "Kill la Kill".',
    'Ken Abe is known for Police in a Pod.',
  ])('is in the title of another work: %s', (text) => {
    const line = { id: 'C1', text: 'Known for: Police in a Pod' }
    const { input, ...story } = told('Frieren')
    const given = { ...story, input: { ...input, catalog: [line] } }
    expect(sensitiveIn([text], given as never)).toBeNull()
    const event = 'Ken Abe survived the Tokyo Arson Attack.'
    expect(sensitiveIn([event], given as never)).toBe(event)
  })

  it.each(['Assassination Classroom', 'Kill Blue', 'Accident Police'])(
    'is the title %s',
    (work) => {
      const title = `${work} Anime Reveals New Trailer`
      expect(sensitiveIn([title], told(work) as never, [], true)).toBeNull()
    }
  )
})
