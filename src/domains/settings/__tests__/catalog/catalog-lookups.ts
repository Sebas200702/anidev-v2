/**
 * Test helper: row and label lookups over the settings catalog pages.
 *
 * @module domains/settings/__tests__/catalog/catalog-lookups
 */
import { findSettingsPage } from '@settings/catalog'
import type { Setting } from '@settings/catalog'

export const rowsOf = (slug: string): Setting[] =>
  findSettingsPage(slug)?.page.blocks.flatMap(({ settings }) => settings) ?? []

export const row = (slug: string, label: string) => {
  const found = rowsOf(slug).find((item) => item.label === label)
  if (!found) throw new Error(`${slug} has no row ${label}`)
  return found
}

export const labels = (setting: Setting) =>
  'options' in setting.control
    ? setting.control.options.map(({ label }) => label)
    : []

export const values = (setting: Setting) =>
  'options' in setting.control
    ? setting.control.options.map(({ value }) => value)
    : []
