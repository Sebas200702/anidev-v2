/** Fakes around the gate: everything is in order until a spec changes it. */
import { vi } from 'vitest'
import { answer, story } from '@news/__tests__/services/composer-support'
import {
  material,
  signal,
  twoOutlets,
} from '@news/__tests__/utils/story-material'
import type { Evidence } from '@news/repositories/news-draft'
import type { Doubt } from '@news/utils/news-doubts'

export const env = { NEWS_AUTO_PUBLISH: 'true' as string | undefined }
export const repo = {
  readStory: vi.fn(),
  insertDraft: vi.fn(),
  replaceDraft: vi.fn(),
  publishedToday: vi.fn(),
}
export const images = vi.fn()
export const reading = vi.fn()
export const changed = vi.fn()
export const write = vi.fn()
/** `isAlone`: one outlet. `decided`: what the transaction would decide. */
export const state = { isAlone: false, decided: [] as Doubt[] }

export const loadMaterial = async () =>
  material({ signals: state.isAlone ? [signal()] : twoOutlets() })

export const sure = { type: 'anime', id: 10, confidence: 1, isMain: true }
export const evidence: Evidence = {
  isStillShown: true,
  hasSureMain: true,
  isAdult: false,
  publishedToday: 0,
}
export const store = async (
  decide: (seen: Evidence) => Doubt[],
  seen = evidence
) => {
  state.decided = decide(seen)
  return { id: 3, slug: 'a', isPublished: state.decided.length === 0 }
}

export const reset = () => {
  vi.clearAllMocks()
  env.NEWS_AUTO_PUBLISH = 'true'
  state.isAlone = false
  repo.readStory.mockResolvedValue({
    ...story(),
    type: 'announcement',
    shown: 'f',
    links: [sure],
  })
  repo.insertDraft.mockImplementation((_, __, decide) => store(decide))
  repo.replaceDraft.mockImplementation((...args) => store(args[4]))
  write.mockResolvedValue(answer)
  repo.publishedToday.mockResolvedValue(0)
  images.mockResolvedValue([{ id: 8, type: 'banner', url: '/b' }])
  reading.mockResolvedValue({
    ok: true,
    output: { agrees: true, findings: [] },
  })
}
