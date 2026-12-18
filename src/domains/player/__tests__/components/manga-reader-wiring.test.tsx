// @vitest-environment happy-dom
/**
 * Wiring of the manga reader: the bar and the settings aside against the
 * real session store, rendered with the real components.
 *
 * @module domains/player/__tests__/components/manga-reader-wiring
 */
import { MangaDockBar } from '@player/components/MangaDockBar'
import { MangaReader } from '@player/components/MangaReader'
import { KindSettings } from '@player/components/SettingsAside'
import {
  closeSettings,
  openSettings,
  pushSettingsView,
} from '@player/services/settings-aside'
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
    useElementSize: () => ({ width: 600, height: 655 }),
  })
)
vi.mock('@player/components/EnhanceTicket', () => ({
  useEnhanceTicket: () => ({}),
  EnhanceTicket: () => null,
  EnhanceMenuContent: () => null,
}))
vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: vi.fn(),
  getMediaLayer: () => null,
  isLayerFullscreen: () => false,
  toggleFullscreen: vi.fn(),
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
let frame: HTMLElement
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
    expect(session.store.getState().chapters).toHaveLength(3)
  )
  await act(async () => {
    root.render(
      <>
        <MangaReader />
        <MangaDockBar />
        <KindSettings kind="manga" target={frame} />
      </>
    )
  })
}

// The aside may portal to the body (phone sheet), so look in the document.
const buttons = () => [...document.querySelectorAll<HTMLElement>('button')]
const byLabel = (label: string) =>
  buttons().find((el) => el.getAttribute('aria-label') === label)
const byText = (text: string) =>
  buttons().find((el) => el.textContent?.trim() === text)
const radio = (text: string) =>
  [...document.querySelectorAll<HTMLElement>('[role=radio]')].find((el) =>
    el.textContent?.includes(text)
  )
const startingWith = (text: string) =>
  buttons().find((el) => el.textContent?.trim().startsWith(text))
const press = async (el: HTMLElement | undefined) => {
  if (!el) throw new Error('control not found')
  await act(async () => el.click())
}
const saved = () => JSON.parse(storage.getItem(MANGA_PREFS_KEY) ?? '{}')
const state = () => session.store.getState()
const openView = async (view: string) => {
  await act(async () => {
    openSettings()
    pushSettingsView(view)
  })
  // The manga tree loads on its own chunk the first time the aside opens.
  await vi.waitFor(() =>
    expect(document.querySelector('[data-settings-aside]')).not.toBeNull()
  )
}
const openReading = () => openView('reading')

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
  // The dock frame lives outside the React root, as on the page.
  frame = document.createElement('div')
  document.body.append(host, frame)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => closeSettings())
  await act(async () => root.unmount())
  host.remove()
  frame.remove()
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
    expect(host.querySelector('[data-detail]')?.textContent).toContain(label)
  })

  it.each([
    ['Width', 'width'],
    ['Original', 'original'],
    ['Height', 'height'],
  ])('fit %s is stored and persisted', async (label, fit) => {
    await mount()
    await openView('display')
    await press(byText(label))
    expect(state().fit).toBe(fit)
    expect(saved().fit).toBe(fit)
  })

  it('resets the zoom from the page display view', async () => {
    await mount()
    await act(async () => session.controls.setZoom(2))
    await openView('display')
    expect(startingWith('Reset zoom to 100%')?.textContent).toContain('200%')
    await press(startingWith('Reset zoom to 100%'))
    expect(state().zoom).toBe(1)
  })
})

describe('settings aside', () => {
  it('opens from the gear and closes from its button', async () => {
    await mount()
    expect(document.querySelector('[data-settings-aside]')).toBeNull()
    await press(byLabel('Settings'))
    expect(document.querySelector('[data-settings-aside]')).not.toBeNull()
    await press(byLabel('Close settings'))
    expect(document.querySelector('[data-settings-aside]')).toBeNull()
  })

  it('closes on a press outside, not on a press inside', async () => {
    await mount()
    await press(byLabel('Settings'))
    const aside = document.querySelector('[data-settings-aside]')
    await act(async () => {
      aside?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    })
    expect(document.querySelector('[data-settings-aside]')).not.toBeNull()
    await act(async () => {
      document.body.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true })
      )
    })
    expect(document.querySelector('[data-settings-aside]')).toBeNull()
  })

  it('persists every setting and restores it after a re-mount', async () => {
    await mount()
    await openView('display')
    await press(byText('Sepia'))
    await press(byText('Crossfade'))
    const [crop, night] = [
      ...document.querySelectorAll<HTMLElement>('[role=switch]'),
    ]
    await press(crop)
    await press(night)
    const slider = document.querySelector<HTMLInputElement>('input[type=range]')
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
    await act(async () => closeSettings())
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
  it('switches the chapter language and reloads its pages', async () => {
    await mount()
    const before = state().pages[0]?.url
    await openView('language')
    await press(radio('Spanish'))
    await vi.waitFor(() => expect(state().language).toBe('es'))
    expect(state().pages[0]?.url).not.toBe(before)
    expect(state().languageNotice).toBeNull()
    expect(host.querySelector('[data-detail]')?.textContent).toContain('ES')
  })

  it('says why when the language lacks the chapter', async () => {
    await mount()
    await openView('language')
    await press(radio('French'))
    await vi.waitFor(() => expect(state().languageNotice).not.toBeNull())
    expect(state().language).toBe('en')
    expect(
      document.querySelector('[data-settings-aside]')?.textContent
    ).toContain(state().languageNotice ?? '—')
  })

  it('says the language is locked when only one exists', async () => {
    await mount(['en'])
    await openView('language')
    expect(document.body.textContent).toContain('Only language of this chapter')
  })
})

describe('fullscreen chrome', () => {
  const enterImmersive = async () => {
    await act(async () => {
      session.controls.setImmersive(true)
      session.controls.toggleChrome()
    })
  }

  const immersiveGear = () =>
    host
      .querySelector('[data-manga-immersive-top]')
      ?.querySelector<HTMLElement>('[aria-label="Settings"]') ?? undefined

  it('opens the same aside from the top bar gear', async () => {
    await mount()
    await enterImmersive()
    await press(immersiveGear())
    expect(document.querySelector('[data-settings-aside]')).not.toBeNull()
    await act(async () => pushSettingsView('reading'))
    await press(radio('Continuous vertical'))
    await press(radio('Left to right'))
    expect(state().reading).toEqual({ mode: 'vertical', direction: 'ltr' })
  })

  it('applies a page display setting from there', async () => {
    await mount()
    await enterImmersive()
    await press(immersiveGear())
    await act(async () => pushSettingsView('display'))
    await press(byText('White'))
    expect(saved().visual.background).toBe('white')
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
  it('opens from the reading view and closes on click', async () => {
    await mount()
    await openReading()
    await press(startingWith('Tap zones'))
    expect(document.querySelector('[data-settings-aside]')).toBeNull()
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
  it('confirms a direction change from the reading view', async () => {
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
