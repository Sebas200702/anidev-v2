/** What an article may say when a new episode is the news. */
import { describe, expect, it } from 'vitest'
import { parseReading } from '@ai/agents/news-author/claim-line'
import { episodePage, RUN_A } from '@ai/__tests__/fixtures/new-episode-page'
import { placesOf } from '@news/services/composer/places'
import { episodeReader, factsOfReading } from '@news/utils/source-claims'
import { buildStoryInput, type StoryInput } from '@news/utils/story-input'
import { material } from './story-material'

const given = material({ entries: [], signals: [] })
const facts = factsOfReading(
  parseReading(RUN_A),
  [episodePage],
  buildStoryInput(given)
)?.facts
const story = buildStoryInput(given, facts)
const catalog = [{ text: 'Studio of Monogatari Off & Monster Season: Shaft' }]
const isOfOther = episodeReader(story, placesOf([episodePage], catalog))

describe('an article on a new episode', () => {
  it.each([
    'Franchise veteran Akiyuki Simbo will again serve as chief director for Yoimonogatari: Mayoi Snail.',
    "Midori Yoshizawa is credited as the episode's director.",
    'Mulasaki Ima performs the episode\'s theme song "Shelter".',
    'Mulasaki Ima performs the theme song "Shelter".',
    'The special stars Eri Kitamura as the character Karen Araragi.',
    'The special aired Thursday at 9:00 p.m.',
    'The special aired on Thursday.',
    'The new episode is animated by SHAFT.',
    'Yoimonogatari: Mayoi Snail will stream on ABEMA.',
    'It began streaming on ABEMA in July 2024.',
    'The anime aired on Thursday.',
    'The anime aired in Japan on Thursday.',
    'The anime aired on Tokyo MX in October 2024.',
    'The anime returns with chief director Akiyuki Simbo.',
    'The anime stars Eri Kitamura as Karen Araragi.',
    'The new anime episode follows "Wazamonogatari: Karen Ogre" and stars Eri Kitamura.',
    '"Wazamonogatari: Karen Ogre" features the theme song "Shelter" by Mulasaki Ima.',
    'Yoimonogatari: Mayoi Snail, with Eri Kitamura',
  ])('may not say: %s', (sentence) => {
    expect(isOfOther(sentence)).toBe(true)
  })

  it.each([
    'Monogatari Off & Monster Season gets new episode Yoimonogatari: Mayoi Snail',
    'Aniplex announced on Thursday another episode of the anime, titled Yoimonogatari: Mayoi Snail.',
    'The company also streamed a teaser trailer for the new episode.',
    '"Wazamonogatari: Karen Ogre" aired on Thursday at 9:00 p.m. JST on Tokyo MX.',
    'The special episode Wazamonogatari: Karen Ogre stars Eri Kitamura as Karen Araragi.',
    'The anime began streaming on ABEMA in July 2024.',
    "The anime's 14th episode followed in October 2024.",
    "The series began exclusive streaming on Japan's ABEMA service in July 2024, and its 14th episode aired in October 2024.",
    'Crunchyroll streamed the series outside Japan.',
    'Shaft animates the series.',
  ])('may say: %s', (sentence) => {
    expect(isOfOther(sentence)).toBe(false)
  })

  it.each<Partial<StoryInput>>([
    { events: ['new-season', 'new-episode'] },
    { eventName: null },
  ])('is the only one judged: %j', (other) => {
    const read = episodeReader(
      { ...story, ...other },
      placesOf([episodePage], [])
    )
    expect(read('The special aired Thursday at 9:00 p.m.')).toBe(false)
  })
})
