/** A page of ordinary length and the article written from it, all invented. */
import type { QuotedClaim } from '@ai/agents'
import type { PageArticle } from '@ai/agents/news-author'
import { factsOfReading } from '@news/utils/source-claims'
import {
  buildStoryInput,
  type CatalogContext,
  mergeFacts,
} from '@news/utils/story-input'
import { animeEntry, material, signal } from './story-material'

const TITLE = 'Lanterns of Yohira'
export const page = {
  number: 1,
  outlet: 'animecorner',
  sourceName: 'Anime Corner',
  date: '2026-12-25',
  paragraphs: [
    `${TITLE} Anime Adds Emi Oka and Jiro Abe to Cast`,
    `The official website of the ${TITLE} anime announced on December 25 that Emi Oka joins the cast as Sanae. Jiro Abe also joins as Tetsu.`,
    `The series will premiere on April 3, 2027. The Bar perform the opening theme "Night Bus".`,
    'Keiichiro Saito is directing the anime at Studio Madhouse, and Tomohiro Suzuki is in charge of the scripts.',
    'Crunchyroll will stream the anime worldwide as it airs.',
  ],
}
const quoted = (
  kind: QuotedClaim['kind'],
  value: string,
  paragraph: number,
  quote: string,
  extras: QuotedClaim['extras'] = {}
): QuotedClaim => ({
  novelty: 'new',
  kind,
  value,
  source: 1,
  paragraph,
  quote,
  extras: { about: TITLE, ...extras },
})
export const claims = [
  quoted('cast', 'Emi Oka', 2, 'Emi Oka joins the cast as Sanae', {
    role: 'Sanae',
  }),
  quoted('cast', 'Jiro Abe', 2, 'Jiro Abe also joins as Tetsu', {
    role: 'Tetsu',
  }),
  quoted('premiere', '2027-04-03', 3, 'will premiere on April 3, 2027'),
  quoted('announced_on', '2026-12-25', 2, 'announced on December 25'),
  quoted('opening_song', 'Night Bus', 3, 'opening theme "Night Bus"', {
    artist: 'The Bar',
  }),
  quoted('staff', 'Keiichiro Saito', 4, 'Keiichiro Saito is directing', {
    role: 'Director',
  }),
  quoted('staff', 'Tomohiro Suzuki', 4, 'Tomohiro Suzuki is in charge', {
    role: 'Scripts',
  }),
  quoted('studio', 'Madhouse', 4, 'the anime at Studio Madhouse'),
  quoted('streaming', 'Crunchyroll', 5, 'Crunchyroll will stream the anime'),
]
const context: CatalogContext = {
  name: TITLE,
  synopsis:
    'In a mountain town where every lantern holds a memory, the apprentice Sanae repairs the lights nobody else will touch. When the oldest lantern goes dark, she and the wandering clockmaker Tetsu set out to find the flame that lit it. Their road leads through villages that have forgotten their own names.',
  format: 'TV',
  studios: ['Madhouse'],
  source: 'Manga',
  sourceTitle: null,
  genres: [],
  themes: [],
  demographics: [],
  announced: null,
  previous: [],
  cast: [],
  staff: [],
  holds: {
    titles: [TITLE],
    cast: [],
    songs: [],
    trailerId: null,
    status: 'upcoming',
  },
}
const signals = [
  signal({
    facts: {
      language: 'en',
      labelled: true,
      events: ['cast'],
      eventWork: TITLE,
      cast: ['Sanae: Emi Oka', 'Tetsu: Jiro Abe'],
    },
  }),
]
const given = material({
  signals,
  entries: [animeEntry({ isMain: true, data: { title: TITLE }, context })],
})
export const read = factsOfReading(
  { main: claims[0], claims },
  [page],
  mergeFacts(signals)
)
export const story = buildStoryInput(given, read?.facts)
export const catalog = story.input.catalog

export const article: PageArticle = {
  headline: `Emi Oka and Jiro Abe join the cast of ${TITLE}`,
  standfirst: `The anime ${TITLE} has new cast members ahead of its premiere on April 3, 2027.`,
  body: [
    {
      subheading: null,
      text: `The official website of the series announced the news on December 25. Emi Oka joins the cast of ${TITLE} as Sanae, and Jiro Abe voices Tetsu. Sanae is the apprentice of the story, and Tetsu its wandering clockmaker.`,
      places: ['S1P2', 'C2'],
    },
    {
      subheading: null,
      text: `The television series premieres on April 3, 2027. The opening theme song, "Night Bus", is by The Bar. Crunchyroll will stream the episodes worldwide while they air in Japan, so viewers outside the country can follow the broadcast from the start.`,
      places: ['S1P3', 'S1P5'],
    },
    {
      subheading: null,
      text: 'Keiichiro Saito directs the anime at Studio Madhouse, and Tomohiro Suzuki handles the scripts. The studio also appears in the catalog entry of the series.',
      places: ['S1P4'],
    },
    {
      subheading: 'The story',
      text: 'The tale takes place in a mountain town where lanterns keep the memories of those who lit them. Sanae is an apprentice who repairs the lights that others refuse to handle. After the oldest lantern goes out, she leaves her home to look for the flame that once fed it. Tetsu, a wandering clockmaker, travels with her. Together they cross villages whose people have forgotten what their homes are called.',
      places: ['C2'],
    },
    {
      subheading: null,
      text: 'The anime adapts a manga of the same name for television. On the road, the apprentice and the clockmaker learn how a town of lanterns came to hold so many memories, while each of the villages they reach has lost a name of its own. For anyone new to the work, the series is a gentle way into a world built on memory and light.',
      places: ['C1', 'C2', 'C3'],
    },
  ],
}
