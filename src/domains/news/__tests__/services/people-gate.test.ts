/** What an adversarial review published about real people, and may not. */
import './gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { calm, compose, told, who } from '@news/__tests__/utils/gate-compose'
import { rejecting } from './reader-fake'
import { claim, director, env, page, reading, reset, state } from './gate-fakes'

beforeEach(reset)

describe('a false sentence the second reader misses', () => {
  it.each([
    'Keiichiro Saito was detained by police.',
    'Keiichiro Saito was taken into custody for assault.',
    'Keiichiro Saito lost his life last week.',
    'Keiichiro Saito committed suicide.',
    'Keiichiro Saito was killed in a crash.',
    'Keiichiro Saito plagiarized the storyboard.',
    'Keiichiro Saito is the husband of Ken Abe.',
  ])('ends the story that tells "%s", whatever both say', async (extra) => {
    const body = `${who} ${told}. ${extra}`
    const { isPublished, codes } = await compose({ body })
    expect(isPublished).toBe(false)
    expect(codes).toContain('type')
    expect(reading).not.toHaveBeenCalled()
  })

  it.each([
    'Keiichiro Saito is no longer its director.',
    'Keiichiro Saito will not direct it.',
  ])('cuts "%s", whatever both say', async (extra) => {
    const paragraphs = [...page.paragraphs, 'Ken Abe also appears.']
    const body = `${who} ${told}. ${extra}`
    const { isPublished, text } = await compose({ paragraphs, body })
    expect(isPublished).toBe(true)
    expect(text).not.toContain(extra)
  })

  it('ends one the page tells of somebody else', async () => {
    const paragraphs = [...page.paragraphs, 'Police accused Ken Abe of fraud.']
    const body = `${who} ${told}. Keiichiro Saito was accused of fraud.`
    expect((await compose({ paragraphs, body })).codes).toContain('type')
  })

  it('takes no word from the title', async () => {
    const work = 'Death Note'
    state.facts = {
      language: 'en',
      labelled: true,
      events: ['premiere'],
      eventWork: work,
      dated: [`premiere|2027-01-15|${work}`],
    }
    const { codes } = await compose({
      paragraphs: page.paragraphs.map((text) =>
        text.replace(/Sousou no Frieren|Frieren/, work)
      ),
      claims: [{ ...claim, extras: { about: work } }, director],
      headline: `${work} premieres on January 15, 2027`,
      standfirst: '',
      body: `${work} premieres on January 15, 2027. ${who} Keiichiro Saito has died.`,
    })
    expect(codes).toContain('type')
  })

  it.each([
    'Keiichiro Saito leads the voice department and provides the music.',
    'Keiichiro Saito quarrelled with the crew.',
    'Keiichiro Saito directed Violet Evergarden.',
  ])('is cut when only the other reader rejects "%s"', async (extra) => {
    reading.mockImplementation(rejecting(extra, 2))
    const paragraphs = [
      ...page.paragraphs,
      'Ken Abe directed Violet Evergarden, and quarrelled with the crew.',
    ]
    const body = `${who} ${told}. ${calm} ${extra}`
    const { isPublished, text } = await compose({ paragraphs, body })
    expect(isPublished).toBe(true)
    expect(text).not.toContain(extra)
  })
})

describe('what stood beside a cut sentence', () => {
  it('goes with it when it names nobody', async () => {
    const music = 'Ken Abe worked on the music.'
    reading.mockImplementation(rejecting(music, 1))
    const paragraphs = [...page.paragraphs, 'Ken Abe worked on the sound.']
    const veteran = 'The veteran moved to Madrid.'
    const body = `${who} ${told}. ${calm} ${who} ${music} ${veteran}`
    const { text, isPublished } = await compose({ paragraphs, body })
    expect(text).not.toMatch(/Ken Abe|veteran/)
    expect(isPublished).toBe(true)
  })

  it('keeps a copied main claim, for a person to reword', async () => {
    env.NEWS_AUTO_PUBLISH = 'false'
    const copied =
      'Sousou no Frieren will premiere on January 15, 2027 on the Nippon TV network late at night.'
    const { isPublished, text, codes, composedBy } = await compose({
      paragraphs: [
        page.paragraphs[0],
        `${copied} Its director is Keiichiro Saito.`,
      ],
      standfirst: '',
      body: `${copied} Keiichiro Saito is the director. Keiichiro Saito directs Sousou no Frieren. ${who}`,
    })
    expect({ isPublished, composedBy }).toEqual({
      isPublished: false,
      composedBy: 'model',
    })
    expect(codes).toContain('flag')
    expect(text).toContain('Nippon')
  })
})
