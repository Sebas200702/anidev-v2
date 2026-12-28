/** Mocks, rows and fakes of the recheck specs. Import it before the composer. */
import '@news/__tests__/services/gate-mocks'
import { vi } from 'vitest'
import {
  page,
  repo,
  reset,
  state,
  store,
} from '@news/__tests__/services/gate-fakes'
import { pageReading } from '@news/__tests__/services/page-reading-fake'
import { story } from '@news/__tests__/services/composer-support'
import { withoutRepeats } from '@news/mappers/source-page'
import { hashOfPages } from '@news/services/composer/tries'

const redisMemory = vi.hoisted(() => ({
  map: new Map<string, string>(),
  isDown: false,
}))
export const memory = redisMemory

vi.mock('@lib/cache/client', () => {
  const up = () => {
    if (redisMemory.isDown) throw new Error('down')
  }
  return {
    redis: {
      get: async (key: string) => {
        up()
        return redisMemory.map.get(key) ?? null
      },
      set: async (key: string, value: string) => {
        up()
        redisMemory.map.set(key, value)
        return 'OK'
      },
    },
  }
})

/** Our catalog entry of the work, with its synopsis. */
vi.mock('@news/services/composer/material', async () => {
  const { animeEntry, material } = await import(
    '@news/__tests__/utils/story-material'
  )
  const context = {
    name: 'Sousou no Frieren',
    format: 'TV',
    studios: ['Madhouse'],
    source: 'Manga',
    sourceTitle: null,
    genres: [],
    themes: [],
    demographics: [],
    previous: [],
    announced: null,
    cast: [{ character: 'Frieren', actor: 'Atsumi Tanezaki' }],
    staff: [],
    synopsis: 'An elf outlives her party. She sets out again.',
    holds: {
      status: 'finished' as const,
      titles: ['Sousou no Frieren'],
      cast: [],
      songs: [],
      trailerId: null,
    },
  }
  const entries = [animeEntry({ isMain: true, context })]
  return { loadMaterial: async () => material({ entries }) }
})

export const HOUR = 3_600_000
export const NOW = new Date('2026-12-28T10:00:00Z').getTime()
export const row = {
  id: 3,
  storyId: 7,
  slug: 'a',
  facts: 'f',
  doubts: [
    { code: 'no-reading' as const },
    { code: 'read-from' as const, detail: 'f', kind: 'k', shown: 'f' },
  ],
  updatedAt: 't1',
  createdMs: NOW - 2 * HOUR,
  draft: {
    title: 'Sousou no Frieren premieres on January 15, 2027',
    standfirst: 'The premiere is set for January 15, 2027.',
    body: [
      { type: 'paragraph' as const, text: 'It will premiere in January.' },
      { type: 'artwork' as const, place: 'opening' as const, mediaId: 8 },
    ],
    composedBy: 'model' as const,
    modelName: 'groq/openai/gpt-oss-120b',
    checkFlags: [],
  },
}
export const dueDrafts = vi.fn()
export const settleDue = vi.fn()
Object.assign(repo, { dueDrafts, settleDue })

/** Two held drafts, of stories 7 and 8. */
export const two = async (storyId?: number) =>
  [7, 8]
    .map((id) => ({ ...row, id, storyId: id }))
    .filter((due) => !storyId || due.storyId === storyId)

export const later = (hours: number) =>
  vi.setSystemTime(Date.now() + hours * HOUR)
/** The second reader fails on its answer, or has no quota left. */
export const failed = { ok: false, error: { reason: 'failed' } }
export const spent = { ok: false, error: { reason: 'exhausted' } }

/** As the reading of these pages at writing time left it. */
export const keepReading = (failures = 0, until = 0) =>
  pageReading.set([], {
    hash: hashOfPages(withoutRepeats([page])),
    failures,
    until,
  })

/** Before each spec. */
export const prepareRecheck = async () => {
  reset()
  await keepReading()
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
  redisMemory.map.clear()
  redisMemory.isDown = false
  repo.readStory.mockResolvedValue({
    ...story(),
    type: 'announcement',
    links: [{ type: 'anime', id: 10, confidence: 1, isMain: true }],
  })
  dueDrafts.mockReset().mockResolvedValue([row])
  settleDue.mockReset().mockImplementation((_, __, decide) => store(decide))
  state.decided = []
}
