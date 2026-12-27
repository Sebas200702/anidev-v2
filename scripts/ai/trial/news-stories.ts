/** Facts of the news mockups, split by who states them. */
import type { NewsWriterInput } from '@ai/agents'

type Story = Omit<NewsWriterInput, 'language'>

const numbered = (prefix: string, texts: string[]) =>
  texts.map((text, i) => ({ id: `${prefix}${i + 1}`, text }))

const SOURCES = ['Anime News Network', 'MyAnimeList']

export const NEWS_STORIES: Record<string, Story> = {
  firefly: {
    storyType: 'announcement',
    facts: numbered('f', [
      'Firefly Wedding (Hotaru no Yomeiri) gets a second season',
      'Announced after the 12th and final episode of the first season',
      'The second season is scheduled to premiere on Fuji TV in 2027',
      'No month or day is given for the premiere',
      'Director Takahiro Kamei returns',
      'Cast: Lynn as Satoko Kirigaya and Kouki Uchiyama as Shinpei Gotou',
      'The official website showed the returning staff, a teaser visual and an announcement video',
    ]),
    catalog: numbered('c', [
      'Season 1 aired from October 9 to December 25, 2026, with 12 episodes by David Production',
      'Season 1 opening is "Period" by iri and its ending is "Yumegokochi" by TOOBOE',
      'Manga by Oreco Tachibana, ran in MangaONE from 2023, finished in January 2026, 79 chapters in 13 volumes',
    ]),
    sources: SOURCES,
  },
  hino: {
    storyType: 'obituary',
    facts: numbered('f', [
      'Hideshi Hino, horror manga creator, has died at age 80',
      'He died on December 21, 2026',
      'His daughter, Naoko Hoshino, announced the death',
      'He had been diagnosed with pancreatic cancer',
      'A private funeral was held by the family',
      'He also created The Town of Pigs',
    ]),
    catalog: numbered('c', [
      'Hideshi Hino is the author of Panorama of Hell and Red Snake',
    ]),
    sources: SOURCES,
  },
  corocoro: {
    storyType: 'industry',
    facts: numbered('f', [
      'CoroCoro Ichiban! magazine is closing',
      'Its last issue ships on February 19',
    ]),
    catalog: [],
    sources: [],
  },
}
