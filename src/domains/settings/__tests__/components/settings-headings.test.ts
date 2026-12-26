import { describe, expect, it } from 'vitest'
import { SETTINGS_CATEGORIES } from '@settings/catalog'
import { SETTINGS_HEADINGS } from '@settings/components/settings-page/headings'

describe('SETTINGS_HEADINGS', () => {
  it('gives every preferences page its emblem and Japanese word', () => {
    const slugs = SETTINGS_CATEGORIES.flatMap(({ pages }) =>
      pages.map(({ slug }) => slug)
    )
    expect(slugs.filter((slug) => !SETTINGS_HEADINGS[slug])).toEqual([])
    expect(Object.keys(SETTINGS_HEADINGS).sort()).toEqual([...slugs].sort())
  })
})
