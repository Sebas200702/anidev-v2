/**
 * @module domains/settings/__tests__/catalog/catalog
 */
import { SETTINGS_CATEGORIES } from '@settings/catalog'
import { SETTINGS_KEYS } from '@settings/constants'
import { isSameSetting } from '@settings/utils/settings-store'
import { describe, expect, it } from 'vitest'

const pages = SETTINGS_CATEGORIES.flatMap(({ pages }) => pages)
const settings = pages.flatMap(({ blocks }) =>
  blocks.flatMap((block) => block.settings)
)

it('has one address per page', () => {
  const slugs = pages.map(({ slug }) => slug)
  expect(new Set(slugs).size).toBe(slugs.length)
})

describe.each(settings.map((item) => [`${item.path} ${item.label}`, item]))(
  '%s',
  (_, { path, control, fallback }) => {
    it('belongs to a stored group', () => {
      expect(Object.keys(SETTINGS_KEYS)).toContain(path.split('.')[0])
    })

    it('can show the value that applies by default', () => {
      if (control.kind === 'switch') expect(typeof fallback).toBe('boolean')
      else if (control.kind === 'range') {
        const shown = Number(fallback) * (control.scale ?? 1)
        expect(shown).toBeGreaterThanOrEqual(control.min)
        expect(shown).toBeLessThanOrEqual(control.max)
      } else {
        let chosen: unknown = [fallback]
        if (control.kind === 'list') chosen = fallback
        else if (control.kind === 'order') {
          chosen = (fallback as { key: unknown }[]).map(({ key }) => key)
        }
        for (const value of chosen as unknown[]) {
          const matches = control.options.filter((option) =>
            isSameSetting(option.value, value)
          )
          expect(matches).toHaveLength(1)
        }
      }
    })
  }
)
