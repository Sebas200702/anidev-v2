/**
 * Test helper: row and label lookups over the settings catalog pages.
 *
 * @module domains/settings/__tests__/catalog/catalog-lookups
 */
import { findSettingsPage } from '@settings/catalog'
import type { Setting } from '@settings/catalog'
import { expect } from 'vitest'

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

/** The labels of every row of a page, in order. */
export const rowLabels = (slug: string): string[] =>
  rowsOf(slug).map(({ label }) => label)

/** Asserts a row offers exactly these option labels and starts on this fallback. */
export const expectChoice = (
  slug: string,
  label: string,
  expectedLabels: string[],
  fallback: unknown
): void => {
  const setting = row(slug, label)
  expect(labels(setting)).toEqual(expectedLabels)
  expect(setting.fallback).toBe(fallback)
}
