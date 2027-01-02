// @vitest-environment happy-dom
/** Specs of the offer of TV mode. */
import { isTvBrowser } from '@tv/components/tv-suggestion/is-tv'
import { bindTvSuggestion } from '@tv/components/tv-suggestion/script'
import { beforeEach, describe, expect, it } from 'vitest'

const TIZEN =
  'Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 Version/7.0 TV Safari/537.36'
const TVS = [
  TIZEN,
  'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 Chrome/108 Safari/537.36',
  'Mozilla/5.0 (Linux; Android 12; BRAVIA 4K VH2) AppleWebKit/537.36 Chrome/120',
  'Mozilla/5.0 (Linux; Android 9; AFTKA) AppleWebKit/537.36 Silk/120 like Chrome/120',
  'Mozilla/5.0 (Linux; Android 12; Google TV) AppleWebKit/537.36 Chrome/120',
]
const OTHERS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126',
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126 Mobile',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Version/17.5 Safari',
]
const offer = () =>
  document.querySelector<HTMLElement>('[data-tv-suggestion]') as HTMLElement

beforeEach(() => {
  localStorage.clear()
  history.replaceState(null, '', '/anime/5/episode/2')
  document.body.innerHTML =
    '<aside hidden data-tv-suggestion><a href="/tv">Open</a><button>No</button></aside>'
})

describe('isTvBrowser', () => {
  it('tells televisions from the rest', () => {
    expect(TVS.map((agent) => isTvBrowser(agent))).toEqual(TVS.map(() => true))
    expect(OTHERS.map((agent) => isTvBrowser(agent))).toEqual(
      OTHERS.map(() => false)
    )
  })
})

describe('a TV browser that says it is plain Android', () => {
  const ANDROID_TV =
    'Mozilla/5.0 (Linux; Android 12; K) AppleWebKit/537.36 Chrome/126 Safari/537.36'
  const TABLET = ANDROID_TV
  const PHONE = OTHERS[1] as string

  it('is told apart by having no touch screen', () => {
    expect(isTvBrowser(ANDROID_TV, 0)).toBe(true)
    expect(isTvBrowser(TABLET, 5)).toBe(false)
    expect(isTvBrowser(PHONE, 0)).toBe(false)
    expect(isTvBrowser(OTHERS[0] as string, 0)).toBe(false)
  })
})

describe('bindTvSuggestion', () => {
  it('offers the same page in TV mode', () => {
    bindTvSuggestion(TIZEN)
    expect(offer().hidden).toBe(false)
    expect(offer().querySelector('a')?.getAttribute('href')).toBe(
      '/tv/anime/5/episode/2'
    )
  })

  it('stays closed once closed', () => {
    bindTvSuggestion(TIZEN)
    offer().querySelector('button')?.click()
    expect(offer().hidden).toBe(true)
    bindTvSuggestion(TIZEN)
    expect(offer().hidden).toBe(true)
  })

  it('never shows outside a TV', () => {
    bindTvSuggestion(OTHERS[0])
    expect(offer().hidden).toBe(true)
  })
})
