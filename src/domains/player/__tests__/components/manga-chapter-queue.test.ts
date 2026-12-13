// @vitest-environment happy-dom
/**
 * Manga chapter list: queueing of the chapters after the start one.
 *
 * @module domains/player/__tests__/components/manga-chapter-queue
 */
import { queueFollowing } from '@manga/components/manga-chapter-list/reading'
import { PROGRESS_KEY_PREFIX } from '@manga/utils/manga-reading-plan'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const dispatch = vi.hoisted(() => vi.fn())
vi.mock('@player/commands', () => ({ dispatch }))

const store = vi.hoisted(() => ({
  state: {
    queue: { order: [] as string[], items: {} as Record<string, unknown> },
  },
}))
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: { getState: () => store.state },
}))
vi.mock('@player/utils/manga-item', () => ({
  createMangaItem: (input: { chapterId: string; chapterNumber: number }) => ({
    resourceId: `ch-${input.chapterId}`,
    input,
  }),
}))

const stubStorage = (entries: Record<string, string>) => {
  const keys = Object.keys(entries)
  vi.stubGlobal('localStorage', {
    length: keys.length,
    key: (index: number) => keys[index] ?? null,
    getItem: (key: string) => entries[key] ?? null,
  })
}

const progressKey = (malId: number, chapterId: number) =>
  `${PROGRESS_KEY_PREFIX}mangadex:${malId}:${chapterId}`

const mount = (
  index: unknown = [
    [11, 1, 20],
    [12, 2, 18],
    [13, 3, 0],
  ]
) => {
  document.body.innerHTML = `
    <section data-mal-id="7" data-language="es" data-title="Berserk"
      data-artwork-url="https://img/a.jpg" data-manga-type="manga">
      <script type="application/json" data-manga-chapter-index>${
        typeof index === 'string' ? index : JSON.stringify(index)
      }</script>
      <div data-manga-resume hidden>
        <span data-manga-resume-title></span>
        <a data-manga-resume-continue></a>
      </div>
    </section>`
  return document.querySelector('section') as HTMLElement
}

beforeEach(() => {
  dispatch.mockReset()
  store.state.queue = { order: [], items: {} }
})
afterEach(() => vi.unstubAllGlobals())

describe('queueFollowing', () => {
  it('enqueues the start chapter and the ones after it', () => {
    stubStorage({ [progressKey(7, 12)]: '4' })
    queueFollowing(mount())
    const { items } = dispatch.mock.calls[0][0]
    expect(dispatch.mock.calls[0][0].type).toBe('enqueueMany')
    expect(
      items.map(
        (item: { input: { chapterId: string } }) => item.input.chapterId
      )
    ).toEqual(['12', '13'])
    expect(items[0].input).toMatchObject({
      malId: 7,
      language: 'es',
      title: 'Berserk',
      artworkUrl: 'https://img/a.jpg',
      mangaType: 'manga',
    })
  })

  it('skips chapters already in the queue', () => {
    stubStorage({ [progressKey(7, 12)]: '4' })
    store.state.queue = {
      order: ['a'],
      items: { a: { resourceId: 'ch-12' } },
    }
    queueFollowing(mount())
    const ids = dispatch.mock.calls[0][0].items.map(
      (item: { input: { chapterId: string } }) => item.input.chapterId
    )
    expect(ids).toEqual(['13'])
  })

  it('dispatches nothing when everything is queued or there are no chapters', () => {
    stubStorage({ [progressKey(7, 13)]: '1' })
    store.state.queue = {
      order: ['a'],
      items: { a: { resourceId: 'ch-13' } },
    }
    queueFollowing(mount())
    queueFollowing(mount([]))
    expect(dispatch).not.toHaveBeenCalled()
  })
})
