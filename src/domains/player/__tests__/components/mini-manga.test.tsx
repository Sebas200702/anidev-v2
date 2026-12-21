// @vitest-environment happy-dom
/**
 * The mini-player of a manga chapter is the reader card (FIG. 28), not the
 * video card: page controls, `12 / 48` counter and no play/pause.
 *
 * @module domains/player/__tests__/components/mini-manga
 */
import { dispatch, resetTransport } from '@player/commands'
import { MiniPlayer } from '@player/components/MiniPlayer'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import * as itemRoute from '@player/utils/item-route'
import { createMangaItem } from '@player/utils/manga-item'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeItem } from '@player/__tests__/helpers/queue'

const { seek, goToRoute } = vi.hoisted(() => ({
  seek: vi.fn(),
  goToRoute: vi.fn(),
}))

vi.mock('@player/services/coordinator', () => ({
  playbackControls: { seek, toggle: vi.fn() },
}))
vi.mock('@player/components/MobileBar/go-to-route', () => ({ goToRoute }))

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined

const setPage = (position: number, total: number) =>
  act(() =>
    playerStore.setState((state) => ({
      playback: {
        ...state.playback,
        durationSeconds: total,
        positionAt: { position, wallClock: Date.now() },
      },
    }))
  )

const mountMini = () => {
  const host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root?.render(<MiniPlayer />))
}

const button = (label: string) =>
  document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)

beforeEach(() => {
  resetTransport()
  playerStore.setState(createInitialState(), true)
  seek.mockClear()
  goToRoute.mockClear()
  dispatch({
    type: 'enqueue',
    item: createMangaItem({
      malId: 2,
      chapterId: '16707',
      chapterNumber: 61,
      language: 'en',
      title: 'Houseki no Kuni',
    }),
  })
  act(() =>
    playerStore.setState((state) => ({
      ui: { ...state.ui, layerMode: 'mini' },
    }))
  )
  setPage(11, 48)
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  document.body.innerHTML = ''
})

describe('manga mini-player', () => {
  it('shows title, chapter and the unpadded page counter', () => {
    mountMini()
    const card = document.querySelector('[data-mini-player]')
    expect(card?.getAttribute('data-mini-variant')).toBe('reader')
    expect(card?.textContent).toContain('Houseki no Kuni')
    expect(card?.textContent).toContain('Ch. 61 · 12 / 48')
  })

  it('renders no playback controls', () => {
    mountMini()
    expect(button('Play')).toBeNull()
    expect(button('Pause')).toBeNull()
    expect(document.querySelector('[role="slider"]')).toBeNull()
    expect(document.querySelector('.aspect-video')).toBeNull()
  })

  it('steps pages by exactly one', () => {
    mountMini()
    act(() => button('Next page')?.click())
    expect(seek).toHaveBeenLastCalledWith(12)
    act(() => button('Previous page')?.click())
    expect(seek).toHaveBeenLastCalledWith(10)
  })

  it('does not step past the first or last page', () => {
    setPage(0, 48)
    mountMini()
    act(() => button('Previous page')?.click())
    expect(seek).toHaveBeenLastCalledWith(0)
    setPage(47, 48)
    act(() => button('Next page')?.click())
    expect(seek).toHaveBeenLastCalledWith(47)
  })

  it('opens the reader route', () => {
    mountMini()
    act(() => button('Open reader')?.click())
    expect(goToRoute).toHaveBeenCalledWith('/manga/2/chapter/16707')
  })

  it('close clears the queue', () => {
    mountMini()
    act(() => button('Close player')?.click())
    expect(playerStore.getState().queue.playOrder).toEqual([])
  })

  it('keeps the drag handle and the media rect the layer follows', () => {
    mountMini()
    expect(document.querySelectorAll('[data-mini-drag]')).toHaveLength(2)
    expect(document.querySelector('[data-mini-media]')).not.toBeNull()
  })
})

describe('expand button per kind', () => {
  const stubRoute = (kind: string, href: string | undefined) => {
    vi.spyOn(itemRoute, 'getItemRoute').mockImplementation((item) =>
      item.kind === kind ? href : undefined
    )
  }
  afterEach(() => vi.restoreAllMocks())

  it('opens the chapter from the manga card', () => {
    mountMini()
    const expand = button('Open reader')
    expect(expand?.disabled).toBe(false)
    act(() => expand?.click())
    expect(goToRoute).toHaveBeenCalledWith('/manga/2/chapter/16707')
  })

  it('opens the music page from the song card', () => {
    dispatch({ type: 'clear' })
    dispatch({ type: 'enqueue', item: makeItem('song') })
    mountMini()
    act(() => button('Expand player')?.click())
    expect(goToRoute).toHaveBeenCalledWith(
      itemRoute.getItemRoute(makeItem('song'))
    )
    expect(goToRoute.mock.calls[0]?.[0]).toMatch(/^\/music\//)
  })

  it('opens the episode page from the video card', () => {
    dispatch({ type: 'clear' })
    dispatch({ type: 'enqueue', item: makeItem('ep') })
    stubRoute('music', '/anime/1/episode/3')
    mountMini()
    act(() => button('Expand player')?.click())
    expect(goToRoute).toHaveBeenCalledWith('/anime/1/episode/3')
  })

  it('shows a disabled button with a hint when there is no page', () => {
    dispatch({ type: 'clear' })
    dispatch({ type: 'enqueue', item: makeItem('song') })
    stubRoute('none', undefined)
    mountMini()
    const expand = button('Expand player')
    expect(expand?.disabled).toBe(true)
    expect(expand?.title).toMatch(/no page/)
    act(() => expand?.click())
    expect(goToRoute).not.toHaveBeenCalled()
  })
})

describe('non-manga mini-player', () => {
  it('keeps play/pause and the video card', () => {
    dispatch({ type: 'clear' })
    dispatch({ type: 'enqueue', item: makeItem('song') })
    mountMini()
    expect(button('Play') ?? button('Pause')).not.toBeNull()
    expect(document.querySelector('[data-mini-variant]')).toBeNull()
  })
})
