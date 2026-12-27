import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (file: string) =>
  readFileSync(new URL(`../../components/${file}`, import.meta.url), 'utf8')

/** `group`, `group-hover:`… without a `/name`. */
const UNNAMED = /(?<=["' ])group(?=[ "'])|group-[\w-]+:/

describe('Read more wrappers around cards', () => {
  it.each([
    'notable-works/notable-works.astro',
    'notable-works/helpers.ts',
    'award-cards/award-cards.astro',
    'award-cards/award-wins.astro',
    'award-cards/helpers.ts',
  ])('names its group in %s', (file) => {
    expect(read(file).match(UNNAMED)?.[0]).toBeUndefined()
  })
})
