/**
 * Tests for the trending dossier helpers and its tab script.
 *
 * @module domains/search/__tests__/components/home-dossier
 */
import {
  getDossierFieldIcon,
  getDossierTopHref,
} from '@search/components/home-dossier/helpers'
import { initDossierTabs } from '@search/components/home-dossier/script'
import { IconHash, IconStarFilled } from '@tabler/icons-react'
import { describe, expect, it } from 'vitest'

describe('home dossier helpers', () => {
  it('links the "Top" action to the catalog sorted by its statistic', () => {
    expect(getDossierTopHref('anime')).toBe('/search/anime/sort-popularity')
    expect(getDossierTopHref('character')).toBe(
      '/search/characters/sort-favorites'
    )
  })

  it('falls back to a hash glyph for unknown fields', () => {
    expect(getDossierFieldIcon('Score')).toBe(IconStarFilled)
    expect(getDossierFieldIcon('Whatever')).toBe(IconHash)
  })
})

type Listener = (event: {
  target: unknown
  key?: string
  preventDefault?: () => void
}) => void

const fakeNode = (index: number) => {
  const attrs = new Map<string, string>()
  return {
    dataset: { index: String(index) },
    hidden: index !== 0,
    attrs,
    setAttribute: (name: string, value: string) => attrs.set(name, value),
    focus: () => attrs.set('focused', 'true'),
  }
}

const setup = () => {
  const tabs = [0, 1, 2].map(fakeNode)
  const panels = [0, 1, 2].map(fakeNode)
  const listeners = new Map<string, Listener>()
  const dossier = {
    querySelectorAll: (selector: string) =>
      selector.includes('tab') ? tabs : panels,
  }
  const tabWith = (tab: (typeof tabs)[number]) => ({
    closest: () => ({ ...tab, closest: () => dossier }),
  })
  const root = {
    addEventListener: (type: string, fn: Listener) => listeners.set(type, fn),
    removeEventListener: (type: string) => listeners.delete(type),
  }
  initDossierTabs(root as never)
  return { tabs, panels, listeners, tabWith }
}

describe('initDossierTabs', () => {
  it('shows the clicked entry and marks its tab', () => {
    const { tabs, panels, listeners, tabWith } = setup()

    listeners.get('click')?.({ target: tabWith(tabs[2]) })

    expect(panels.map(({ hidden }) => hidden)).toEqual([true, true, false])
    expect(tabs[2].attrs.get('aria-selected')).toBe('true')
    expect(tabs[0].attrs.get('aria-selected')).toBe('false')
  })

  it('moves with the arrow keys, wrapping around', () => {
    const { tabs, panels, listeners, tabWith } = setup()

    listeners.get('keydown')?.({
      target: tabWith(tabs[0]),
      key: 'ArrowUp',
      preventDefault: () => undefined,
    })

    expect(panels[2].hidden).toBe(false)
    expect(tabs[2].attrs.get('focused')).toBe('true')
  })
})
