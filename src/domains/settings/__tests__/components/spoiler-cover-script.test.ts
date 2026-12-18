// @vitest-environment happy-dom
/**
 * @module domains/settings/__tests__/components/spoiler-cover-script
 */
import {
  initSpoilerCover,
  markSpoilers,
  SPOILER_LABEL,
} from '@settings/components/spoiler-cover/script'
import { beforeEach, expect, it } from 'vitest'

beforeEach(() => {
  document.documentElement.removeAttribute('data-spoilers')
  document.body.innerHTML = `<a href="/ep/1"><div data-spoiler="thumb" id="thumb"></div><span data-spoiler="title" id="title">Name</span></a>
    <div data-spoiler="cast" id="cast"><a href="/c/1" id="name">Violet</a></div>
    <button data-spoiler-reveal-all hidden id="all">Show spoilers</button>
    <p data-spoiler="synopsis" id="plain">Text</p><h1 data-spoiler="title" id="heading">Title</h1>`
})

const click = (id: string) => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true })
  document.getElementById(id)?.dispatchEvent(event)
  return event
}

it('makes a part pressable only when nothing interactive is around it', () => {
  document.documentElement.dataset.spoilers = 'thumb synopsis cast title'
  markSpoilers()
  const plain = document.getElementById('plain') as HTMLElement
  expect(plain.getAttribute('role')).toBe('button')
  expect(plain.getAttribute('aria-label')).toBe(SPOILER_LABEL)
  expect(plain.tabIndex).toBe(0)
  // In a link, around a link, or a heading: no role, no tab stop, no label.
  for (const id of ['thumb', 'title', 'cast', 'heading']) {
    const element = document.getElementById(id) as HTMLElement
    expect(element.hasAttribute('role')).toBe(false)
    expect(element.hasAttribute('aria-label')).toBe(false)
    expect(element.hasAttribute('tabindex')).toBe(false)
  }
})

it('gives a part back when its kind is no longer covered', () => {
  document.documentElement.dataset.spoilers = 'synopsis'
  markSpoilers()
  document.documentElement.dataset.spoilers = ''
  markSpoilers()
  expect(document.getElementById('plain')?.hasAttribute('aria-label')).toBe(
    false
  )
})

it('does not follow the link on the first click on a covered part, but does on the next', () => {
  document.documentElement.dataset.spoilers = 'thumb title'
  initSpoilerCover()
  const first = click('thumb')
  expect(first.defaultPrevented).toBe(true)
  expect(document.getElementById('thumb')?.hasAttribute('data-revealed')).toBe(
    true
  )
  expect(click('thumb').defaultPrevented).toBe(false)
  expect(document.getElementById('title')?.hasAttribute('data-revealed')).toBe(
    false
  )
})

it('uncovers a part around a link when the link inside is pressed', () => {
  document.documentElement.dataset.spoilers = 'cast'
  initSpoilerCover()
  expect(click('name').defaultPrevented).toBe(true)
  expect(click('name').defaultPrevented).toBe(false)
})

it('uncovers with Enter or Space on the focused part', () => {
  document.documentElement.dataset.spoilers = 'synopsis'
  initSpoilerCover()
  const plain = document.getElementById('plain') as HTMLElement
  plain.dispatchEvent(
    new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
  )
  expect(plain.hasAttribute('data-revealed')).toBe(true)
})

it('uncovers with Enter on a link inside a covered part, before it opens', () => {
  document.documentElement.dataset.spoilers = 'cast'
  initSpoilerCover()
  const event = new KeyboardEvent('keydown', {
    key: 'Enter',
    bubbles: true,
    cancelable: true,
  })
  document.getElementById('name')?.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
  expect(document.getElementById('cast')?.hasAttribute('data-revealed')).toBe(
    true
  )
})

it('shows the Show spoilers button only while something is covered', () => {
  const all = document.getElementById('all') as HTMLButtonElement
  markSpoilers()
  expect(all.hidden).toBe(true)
  document.documentElement.dataset.spoilers = 'title'
  markSpoilers()
  expect(all.hidden).toBe(false)
  document.documentElement.dataset.spoilers = ''
  markSpoilers()
  expect(all.hidden).toBe(true)
})

it('uncovers every covered part with the button, the heading included, then hides it', () => {
  document.documentElement.dataset.spoilers = 'thumb title synopsis cast'
  initSpoilerCover()
  const all = document.getElementById('all') as HTMLButtonElement
  all.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true })
  )
  for (const id of ['thumb', 'title', 'cast', 'heading', 'plain']) {
    expect(document.getElementById(id)?.hasAttribute('data-revealed')).toBe(
      true
    )
  }
  expect(all.hidden).toBe(true)
  expect(document.activeElement?.id).toBe('thumb')
})
