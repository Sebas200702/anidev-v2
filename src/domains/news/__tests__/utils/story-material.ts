import type {
  StoryEntry,
  StoryMaterial,
  StorySignal,
} from '@news/utils/story-input'

export const signal = (over: Partial<StorySignal> = {}): StorySignal => ({
  sourceName: 'Anime News Network',
  title: 'Frieren sets a date',
  facts: {
    language: 'en',
    labelled: true,
    events: ['premiere'],
    eventWork: 'Sousou no Frieren',
    dated: ['premiere|2027-01-15|Sousou no Frieren'],
    staff: ['Director: Keiichiro Saito'],
  },
  ...over,
})

/** The same news from two outlets: nobody has to confirm it. */
export const twoOutlets = () => [
  signal(),
  signal({ sourceName: 'Anime Corner' }),
]

export const animeEntry = (over: Partial<StoryEntry> = {}): StoryEntry => ({
  type: 'anime',
  id: 1,
  confidence: 1,
  isMain: false,
  data: {
    title: 'Sousou no Frieren',
    year: 2023,
    status: 'Finished Airing',
    synopsis: 'A long synopsis',
  },
  ...over,
})

export const material = (over: Partial<StoryMaterial> = {}): StoryMaterial => ({
  type: 'date',
  signals: [signal()],
  entries: [animeEntry({ isMain: true })],
  ...over,
})
