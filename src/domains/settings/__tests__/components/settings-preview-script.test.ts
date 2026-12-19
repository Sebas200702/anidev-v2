// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installEnumerableStorage } from '@settings/__tests__/support/enumerable-storage'

vi.mock('@config/env')

import { drawPreview } from '@settings/components/settings-preview/script'

let storage: Storage
const text = (name: string) =>
  document.querySelector(`[data-preview-${name}]`)?.textContent
const el = (name: string) =>
  document.querySelector(`[data-preview-${name}]`) as HTMLElement

const store = (key: string, value: unknown) =>
  storage.setItem(key, JSON.stringify(value))

beforeEach(() => {
  storage = installEnumerableStorage()
  document.documentElement.removeAttribute('data-title-lang')
})
afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

describe('drawPreview', () => {
  it('does nothing without a preview', () => {
    document.body.innerHTML = '<p data-preview-skip>keep</p>'
    expect(() => drawPreview()).not.toThrow()
    expect(text('skip')).toBe('keep')
  })

  it('draws the episode resume, quality and skip chip', () => {
    document.body.innerHTML = `<div data-settings-preview>
      <i data-preview-resume></i><i data-preview-quality></i>
      <b data-preview-skip></b><i data-preview-skip-text></i></div>`
    store('anidev:player:prefs', {
      video: {
        resume: 'ask',
        quality: { mode: 'fixed', height: 720 },
        skipSegments: 'auto',
      },
    })
    drawPreview()
    expect(text('resume')).toBe('Asks where to start')
    expect(text('quality')).toBe('720p')
    expect(text('skip-text')).toBe('Opening skipped')
    expect(el('skip').hasAttribute('hidden')).toBe(false)
  })

  it('hides the skip chip when segments are never skipped', () => {
    document.body.innerHTML = `<div data-settings-preview>
      <i data-preview-resume></i><i data-preview-quality></i>
      <b data-preview-skip></b><i data-preview-skip-text></i></div>`
    store('anidev:player:prefs', { video: { skipSegments: 'never' } })
    drawPreview()
    expect(el('skip').hasAttribute('hidden')).toBe(true)
    expect(text('skip-text')).toBe('Skip opening')
  })

  it('draws the crossfade shape and its caption', () => {
    document.body.innerHTML = `<div data-settings-preview><svg>
      <path data-preview-fade="out"/><path data-preview-fade="in"/></svg>
      <i data-preview-fade-text></i></div>`
    store('anidev:player:prefs', { crossfadeSeconds: 2 })
    drawPreview()
    expect(text('fade-text')).toBe('2 s with both songs')
    expect(
      document.querySelector('[data-preview-fade="out"]')?.getAttribute('d')
    ).toBe('M0 4H149L171 54H0Z')
    store('anidev:player:prefs', { crossfadeSeconds: 0 })
    drawPreview()
    expect(text('fade-text')).toBe('One right after the other')
  })

  it('draws the language preview for subtitles', () => {
    document.documentElement.dataset.titleLang = 'ja'
    document.body.innerHTML = `<div data-settings-preview>
      <i data-preview-audio></i><i data-preview-title></i>
      <i data-preview-sub></i><i data-preview-sub-text></i>
      <i data-preview-quality></i></div>`
    store('anidev:player:prefs', { language: { preferred: 'en' } })
    store('anidev:settings', {})
    drawPreview()
    expect(text('title')).toBe('進撃の巨人')
    expect(text('sub-text')).toBe('The adventure is over.')
    expect(text('audio')).toMatch(/^Japanese audio, subtitles in /)
    expect(el('sub').hasAttribute('hidden')).toBe(false)
  })

  it('draws the language preview for a dub with the romaji title', () => {
    document.body.innerHTML = `<div data-settings-preview>
      <i data-preview-audio></i><i data-preview-title></i>
      <i data-preview-sub></i><i data-preview-sub-text></i>
      <i data-preview-quality></i></div>`
    store('anidev:player:prefs', {
      language: { preferred: 'fr', audio: 'dub' },
    })
    drawPreview()
    expect(text('title')).toBe('Shingeki no Kyojin')
    expect(text('audio')).toMatch(/^Audio in /)
    expect(el('sub').hasAttribute('hidden')).toBe(true)
  })

  it('draws the queue note and the end of the queue', () => {
    document.body.innerHTML = `<div data-settings-preview><div>
      <span data-preview-kind="anime">a</span>
      <span data-preview-kind="music">m</span>
      <i data-preview-queue-note></i><i data-preview-queue-end></i></div></div>`
    store('anidev:player:prefs', {
      queue: { isCombined: false, onEnd: 'next' },
    })
    drawPreview()
    expect(text('queue-end')).toBe('Then the next season')
    expect(text('queue-note')).toBe(
      'Only episodes. Songs and chapters wait in their own queue'
    )
    const [anime, music] = [
      ...document.querySelectorAll<HTMLElement>('[data-preview-kind]'),
    ]
    expect(anime?.hidden).toBe(false)
    expect(music?.hidden).toBe(true)
  })

  it('shows every kind when the queue is combined', () => {
    document.body.innerHTML = `<div data-settings-preview><div>
      <span data-preview-kind="music">m</span>
      <i data-preview-queue-note></i><i data-preview-queue-end></i></div></div>`
    store('anidev:player:prefs', { queue: { isCombined: true, onEnd: 'stop' } })
    drawPreview()
    expect(text('queue-note')).toBe('Episodes, songs and chapters in one line')
    expect(
      document.querySelector<HTMLElement>('[data-preview-kind]')?.hidden
    ).toBe(false)
  })

  it('styles the subtitle sample from the stored style', () => {
    document.body.innerHTML = `<div data-settings-preview>
      <p data-preview-subtitle><span>Hi</span></p></div>`
    drawPreview()
    const span = document.querySelector('span') as HTMLElement
    expect(span.style.paintOrder).toBe('stroke fill')
    expect(el('subtitle').style.fontSize).toMatch(/^calc\(/)
  })
})
