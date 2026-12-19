/**
 * Registers the module mocks and browser stubs of the manga reader tests.
 * Load it with `await vi.hoisted(() => import(...))` so the mocks exist before
 * the reader is imported; steer them through {@link holder}.
 *
 * @module domains/player/__tests__/helpers/manga-reader-env
 */
import type { MangaItem } from '@player/types'
import { vi } from 'vitest'

/** State the mocked modules read: session, playing item and frame size. */
export const holder = {
  session: undefined as unknown,
  item: undefined as unknown as MangaItem,
  size: { width: 600, height: 800 },
}

/** Builds a manga queue item for the given chapter. */
export const makeMangaItem = (
  title: string,
  sourceId: string,
  chapterId: string
): MangaItem => ({
  uid: 'u1',
  resourceId: `manga:${chapterId}`,
  kind: 'manga',
  title,
  transition: { crossfadeSeconds: 0, autoAdvance: false },
  payload: { sourceId, mangaId: '1', chapterId, language: 'en' },
})

vi.mock('@player/services/manga-session/singleton', () => ({
  getMangaSession: () => holder.session,
  mangaSource: {},
}))
vi.mock('@player/stores/use-player-store', () => ({
  useCurrentItem: () => holder.item,
  usePlaybackStatus: () => 'playing',
  usePlayerStore: (select: (s: unknown) => unknown) =>
    select({
      prefs: {
        enhance: { enabled: false },
        saving: { isSleepAllowed: true },
      },
    }),
}))
vi.mock(
  '@player/components/MangaReader/use-element-size',
  async (original) => ({
    ...(await original<object>()),
    useElementSize: () => holder.size,
  })
)

/** Stubs the browser APIs the reader needs, to run before each test. */
export const stubReaderGlobals = () => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  class NoopObserver {
    observe() {}
    disconnect() {}
    unobserve() {}
  }
  vi.stubGlobal('IntersectionObserver', NoopObserver)
  vi.stubGlobal('ResizeObserver', NoopObserver)
  // happy-dom rejects a cancelled animation; the reader only needs the call.
  vi.spyOn(Element.prototype, 'animate').mockReturnValue({
    cancel() {},
  } as unknown as Animation)
}
