// @vitest-environment happy-dom
/**
 * Wiring of the manga reader: bar menus and settings sheet against the real
 * session store, rendered with the real components.
 *
 * @module domains/player/__tests__/components/manga-reader-wiring
 */
import { MangaDockBar } from '@player/components/MangaDockBar'
import { MangaReader } from '@player/components/MangaReader'
import { MangaReaderEngine } from '@player/engines/manga'
import { FixtureMangaSource } from '@player/manga-sources'
import type { MangaSource } from '@player/manga-sources'
import { createMangaSession } from '@player/services/manga-session'
import type { MangaSession } from '@player/services/manga-session'
import { ZONES_SEEN_KEY } from '@player/components/MangaReader/use-first-zone-help'
import { MANGA_PREFS_KEY } from '@player/services/manga-session/prefs'
import type { MangaItem } from '@player/types'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const item: MangaItem = {
  uid: 'u1',
  resourceId: 'manga:en-2',
  kind: 'manga',
  title: 'Frieren',
  transition: { crossfadeSeconds: 0, autoAdvance: false },
  payload: {
    sourceId: 'fixture',
    mangaId: '1',
    chapterId: 'en-2',
    language: 'en',
  },
}

const holder = vi.hoisted(() => ({ session: undefined as unknown }))

vi.mock('@player/services/manga-session/singleton', () => ({
  getMangaSession: () => holder.session,
  mangaSource: {},
}))
vi.mock('@player/stores/use-player-store', () => ({
  useCurrentItem: () => item,
  usePlaybackStatus: () => 'playing',
  usePlayerStore: (select: (s: unknown) => unknown) =>
    select({ prefs: { enhance: { enabled: false } } }),
}))
vi.mock(
  '@player/components/MangaReader/use-element-size',
  async (original) => ({
    ...(await original<object>()),
    useElementSize: () => ({ width: 600, height: 655 }),
  })
)
vi.mock('@player/components/EnhanceTicket', () => ({
  useEnhanceTicket: () => ({}),
  EnhanceTicket: () => null,
  EnhanceMenuContent: () => null,
}))
vi.mock('@player/services/enhance', () => ({
  updateEnhanceSettings: vi.fn(),
  openEnhancePanel: vi.fn(),
}))

const makeStorage = (): Storage => {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
  } as Storage
}

let root: Root
let host: HTMLElement
let session: MangaSession
let storage: Storage

/** Fixture library with extra languages that have no chapters. */
const sourceWith = (languages: string[]): MangaSource => {
  const base = new FixtureMangaSource()
  return {
    id: base.id,
    listLanguages: async () => languages,
    listChapters: (mangaId, language) => base.listChapters(mangaId, language),
    getPages: (ref) => base.getPages(ref),
  } as MangaSource
}

const mount = async (languages = ['en', 'es', 'fr']) => {
  const source = sourceWith(languages)
  session = createMangaSession({ source, storage, openChapter: vi.fn() })
  holder.session = session
  const engine = new MangaReaderEngine({
    source,
    preloadImage: () => () => {},
  })
  session.bind(engine)
  await engine.load(item, { signal: new AbortController().signal })
  await vi.waitFor(() =>
    expect(session.store.getState().chapters.length).toBe(3)
  )
  await act(async () => {
    root.render(
      <>
        <MangaReader />
        <MangaDockBar />
      </>
    )
  })
}

const buttons = () => [...host.querySelectorAll<HTMLElement>('button')]
const byLabel = (label: string) =>
  buttons().find((el) => el.getAttribute('aria-label') === label)
const byText = (text: string) =>
  buttons().find((el) => el.textContent?.trim() === text)
const radio = (text: string) =>
  [...host.querySelectorAll<HTMLElement>('[role=menuitemradio]')].find((el) =>
    el.textContent?.trim().startsWith(text)
  )
const press = async (el: HTMLElement | undefined) => {
  if (!el) throw new Error('control not found')
  await act(async () => el.click())
}
const saved = () => JSON.parse(storage.getItem(MANGA_PREFS_KEY) ?? '{}')
const state = () => session.store.getState()
const openReading = () => press(byText('rtl') ?? byText('ltr'))

beforeEach(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    }
  )
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    }
  )
  // happy-dom rejects a cancelled animation; the reader only needs the call.
  vi.spyOn(Element.prototype, 'animate').mockReturnValue({
    cancel() {},
  } as unknown as Animation)
  storage = makeStorage()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('reading layout', () => {
  it.each([
    ['Single page', 'single'],
    ['Double page', 'double'],
    ['Continuous vertical', 'vertical'],
    ['Continuous horizontal', 'horizontal'],
  ])('mode %s reaches the session and the reader', async (label, mode) => {
    await mount()
    await openReading()
    await press(radio(label))
    expect(state().reading.mode).toBe(mode)
    const isContinuous = mode === 'vertical' || mode === 'horizontal'
    expect(host.querySelector('[data-manga-viewport]') === null).toBe(
      isContinuous
    )
  })

  it.each([
    ['Left to right', 'ltr'],
    ['Right to left', 'rtl'],
  ])('direction %s reaches the session and the bar', async (label, dir) => {
    await mount()
    await openReading()
    await press(radio(label))
    expect(state().reading.direction).toBe(dir)
    expect(byText(dir)).toBeDefined()
  })

  it.each([
    ['Fit width', 'width'],
    ['Original size', 'original'],
    ['Fit height', 'height'],
  ])('fit %s is stored and persisted', async (label, fit) => {
    await mount()
    await press(byText('Height'))
    await press(radio(label))
    expect(state().fit).toBe(fit)
    expect(saved().fit).toBe(fit)
    expect(host.querySelector('[role=menu]')).toBeNull()
  })

  it('resets the zoom from the bar', async () => {
    await mount()
    await act(async () => session.controls.setZoom(2))
    expect(byLabel('Reset zoom')?.textContent).toContain('200%')
    await press(byLabel('Reset zoom'))
    expect(state().zoom).toBe(1)
  })
})

describe('settings sheet', () => {
  it('opens from the gear and closes from its button', async () => {
    await mount()
    expect(host.querySelector('[data-manga-settings]')).toBeNull()
    await press(byLabel('Reading settings'))
    expect(host.querySelector('[data-manga-settings]')).not.toBeNull()
    await press(byLabel('Close settings'))
    expect(host.querySelector('[data-manga-settings]')).toBeNull()
  })

  it('persists every setting and restores it after a re-mount', async () => {
    await mount()
    await press(byLabel('Reading settings'))
    await press(byText('Sepia'))
    await press(byText('Fade'))
    const [crop, night] = [
      ...host.querySelectorAll<HTMLInputElement>('input[type=checkbox]'),
    ]
    await press(crop)
    await press(night)
    const slider = host.querySelector<HTMLInputElement>('input[type=range]')
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      )?.set
      set?.call(slider, '70')
      slider?.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(saved()).toMatchObject({
      animation: 'fade',
      visual: {
        background: 'sepia',
        cropMargins: true,
        nightFilter: true,
        brightness: 70,
      },
    })
    await act(async () => root.unmount())
    root = createRoot(host)
    await mount()
    expect(state().animation).toBe('fade')
    expect(state().visual).toMatchObject({
      background: 'sepia',
      cropMargins: true,
      nightFilter: true,
      brightness: 70,
    })
  })
})

describe('language', () => {
  it('switches the chapter language, reloads its pages and closes the menu', async () => {
    await mount()
    const before = state().pages[0]?.url
    await press(byText('EN'))
    await press(radio('Spanish'))
    await vi.waitFor(() => expect(state().language).toBe('es'))
    expect(state().pages[0]?.url).not.toBe(before)
    expect(state().languageNotice).toBeNull()
    expect(byText('ES')).toBeDefined()
    expect(host.querySelector('[role=menu]')).toBeNull()
  })

  it('keeps the menu open and says why when the language lacks the chapter', async () => {
    await mount()
    await press(byText('EN'))
    await press(radio('French'))
    await vi.waitFor(() => expect(state().languageNotice).not.toBeNull())
    expect(state().language).toBe('en')
    expect(host.querySelector('[role=status]')?.textContent).toContain('FR')
  })

  it('locks the ticket when only one language exists', async () => {
    await mount(['en'])
    const ticket = byText('EN')
    expect(ticket?.getAttribute('aria-disabled')).toBe('true')
    await press(ticket)
    expect(host.querySelector('[role=menu]')).toBeNull()
  })
})

describe('fullscreen chrome', () => {
  const enterImmersive = async () => {
    await act(async () => {
      session.controls.setImmersive(true)
      session.controls.toggleChrome()
    })
  }

  it('changes the layout from the top bar', async () => {
    await mount()
    await enterImmersive()
    await press(byLabel('Reading'))
    await press(radio('Continuous vertical'))
    await press(radio('Left to right'))
    expect(state().reading).toEqual({ mode: 'vertical', direction: 'ltr' })
  })

  it('opens the settings sheet and applies a setting', async () => {
    await mount()
    await enterImmersive()
    const gears = buttons().filter(
      (el) => el.getAttribute('aria-label') === 'Reading settings'
    )
    await press(gears[0])
    expect(host.querySelector('[data-manga-settings]')).not.toBeNull()
    await press(byText('White'))
    expect(saved().visual.background).toBe('white')
  })

  it('switches language from the top bar', async () => {
    await mount()
    await enterImmersive()
    await press(byLabel('Chapter language'))
    await press(radio('Spanish'))
    await vi.waitFor(() => expect(state().language).toBe('es'))
  })
})

describe('fit mode scales the page inside the frame', () => {
  const pageBox = () =>
    host.querySelector<HTMLElement>('[data-manga-viewport] > div')

  it.each([
    // Fixture pages are 800x1200 in a 600x655 frame.
    ['Fit height', 'height', 655 * (800 / 1200), 655],
    ['Fit width', 'width', 600, 600 * (1200 / 800)],
    ['Original size', 'original', 800, 1200],
  ])('%s sizes the page box', async (label, fit, width, height) => {
    await mount()
    await act(async () => session.controls.setFit(fit as 'width'))
    const box = pageBox()
    expect(Number.parseFloat(box?.style.width ?? '')).toBeCloseTo(width, 1)
    expect(Number.parseFloat(box?.style.height ?? '')).toBeCloseTo(height, 1)
    expect(label).toBeTruthy()
  })

  it('applies the zoom as a transform over the fitted box', async () => {
    await mount()
    await act(async () => session.controls.setZoom(2))
    expect(pageBox()?.style.transform).toContain('scale(2)')
  })
})

describe('tap zone help', () => {
  it('opens from the reading menu and closes on click', async () => {
    await mount()
    await openReading()
    await press(radio('Tap zones'))
    expect(state().menu).toBe('zones')
    expect(host.querySelector('[data-manga-zone-help]')).not.toBeNull()
    await press(
      host.querySelector<HTMLElement>('[data-manga-zone-help]') ?? undefined
    )
    expect(state().menu).toBeNull()
    expect(host.querySelector('[data-manga-zone-help]')).toBeNull()
  })
})

describe('direction toast', () => {
  it('confirms a direction change from the reading menu', async () => {
    await mount()
    await openReading()
    await press(radio('Left to right'))
    expect(host.querySelector('[data-manga-toast]')?.textContent).toContain(
      'Left to right'
    )
  })
})

describe('minimap', () => {
  it('appears while zoomed and its pill resets the zoom', async () => {
    await mount()
    expect(host.querySelector('[data-manga-minimap]')).toBeNull()
    await act(async () => session.controls.setZoom(2))
    expect(host.querySelector('[data-manga-minimap]')).not.toBeNull()
    const pill = buttons().find((el) => el.textContent?.trim() === 'Reset zoom')
    await press(pill)
    expect(state().zoom).toBe(1)
    expect(host.querySelector('[data-manga-minimap]')).toBeNull()
  })
})

describe('first-open tap zone help', () => {
  const touch = (matches: boolean) =>
    vi.stubGlobal('matchMedia', () => ({
      matches: matches,
      addEventListener() {},
      removeEventListener() {},
    }))
  const seen = () => globalThis.localStorage?.getItem(ZONES_SEEN_KEY)

  afterEach(() => globalThis.localStorage?.removeItem(ZONES_SEEN_KEY))

  it('opens once on a touch device', async () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    })
    touch(true)
    await mount()
    expect(state().menu).toBe('zones')
    expect(seen()).toBe('1')
    await act(async () => session.controls.setMenu(null))
    await act(async () => root.unmount())
    root = createRoot(host)
    await mount()
    expect(state().menu).toBeNull()
  })

  it('stays closed with a mouse', async () => {
    touch(false)
    await mount()
    expect(state().menu).toBeNull()
  })
})

describe('original size fit', () => {
  it('says the page can be dragged once it exceeds the frame', async () => {
    await mount()
    await act(async () => session.controls.setFit('original'))
    await act(async () => session.controls.reportPageSize(0, 300, 400))
    expect(host.querySelector('[data-manga-original-hint]')).toBeNull()
    await act(async () => session.controls.reportPageSize(0, 1800, 2600))
    expect(host.querySelector('[data-manga-original-hint]')?.textContent).toBe(
      'Original size · drag to pan'
    )
    await act(async () => session.controls.setFit('height'))
    expect(host.querySelector('[data-manga-original-hint]')).toBeNull()
  })
})
