/**
 * "Help improve image search" lives on the Privacy page, on by default.
 *
 * @module domains/settings/__tests__/catalog/image-search
 */
import { SETTINGS_CATEGORIES } from '@settings/catalog'
import { expect, it } from 'vitest'

it('offers the contributor switch on Privacy, default on', () => {
  const page = SETTINGS_CATEGORIES.flatMap(({ pages }) => pages).find(
    (p) => p.slug === 'privacy'
  )
  const setting = page?.blocks
    .flatMap((b) => b.settings)
    .find((s) => s.path === 'site.privacy.imageSearch')
  expect(setting?.label).toBe('Help improve image search')
  expect(setting?.control).toEqual({ kind: 'switch' })
  expect(setting?.fallback).toBe(true)
})
