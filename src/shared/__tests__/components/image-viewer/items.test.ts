import { describe, expect, it } from 'vitest'
import {
  getDownloadName,
  isPlainPrimaryClick,
  toViewerItems,
} from '@components/image-viewer/items'

const plain = {
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
}

describe('isPlainPrimaryClick', () => {
  it('accepts an unmodified primary click', () => {
    expect(isPlainPrimaryClick(plain)).toBe(true)
  })

  it('leaves modified or secondary clicks to the browser', () => {
    expect(isPlainPrimaryClick({ ...plain, button: 1 })).toBe(false)
    expect(isPlainPrimaryClick({ ...plain, metaKey: true })).toBe(false)
    expect(isPlainPrimaryClick({ ...plain, ctrlKey: true })).toBe(false)
    expect(isPlainPrimaryClick({ ...plain, shiftKey: true })).toBe(false)
    expect(isPlainPrimaryClick({ ...plain, altKey: true })).toBe(false)
  })
})

describe('toViewerItems', () => {
  const anchors = [
    { href: 'https://x.test/a.jpg', title: 'A', isRendered: true },
    { href: 'https://x.test/b.jpg', isRendered: false },
    { href: 'https://x.test/c.webp', downloadName: 'c-full', isRendered: true },
    { href: '', isRendered: true },
  ]

  it('keeps rendered anchors with an href, in DOM order', () => {
    const { items } = toViewerItems(anchors, 0)
    expect(items.map((item) => item.src)).toEqual([
      'https://x.test/a.jpg',
      'https://x.test/c.webp',
    ])
  })

  it('maps the clicked DOM position onto the filtered list', () => {
    expect(toViewerItems(anchors, 2).index).toBe(1)
    expect(toViewerItems(anchors, 0).index).toBe(0)
  })

  it('falls back to the first item when the clicked one is filtered out', () => {
    expect(toViewerItems(anchors, 1).index).toBe(0)
  })

  it('fills the title and the download name', () => {
    const { items } = toViewerItems(anchors, 0)
    expect(items[0]).toEqual({
      src: 'https://x.test/a.jpg',
      title: 'A',
      downloadName: 'a.jpg',
    })
    expect(items[1]).toMatchObject({ title: 'Image', downloadName: 'c-full' })
  })
})

describe('getDownloadName', () => {
  it('prefers the explicit name', () => {
    expect(getDownloadName('https://x.test/a.jpg', 'poster')).toBe('poster')
  })

  it('uses the last URL path segment', () => {
    expect(getDownloadName('https://x.test/img/b.png?w=1')).toBe('b.png')
  })

  it('falls back to a generic name', () => {
    expect(getDownloadName('https://x.test/')).toBe('image')
    expect(getDownloadName('not a url')).toBe('image')
  })
})
