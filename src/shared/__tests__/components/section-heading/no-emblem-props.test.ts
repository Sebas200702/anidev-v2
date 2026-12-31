import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CONTACT_SECTIONS } from '@shared/content/contact'
import { FAQ_SECTIONS } from '@shared/content/faq'

const src = join(process.cwd(), 'src')
const read = (path: string) => readFileSync(join(src, path), 'utf8')

describe('heading emblem leftovers', () => {
  it('keeps the section heading on FAQ and contact with a flag', () => {
    for (const section of [...CONTACT_SECTIONS, ...FAQ_SECTIONS])
      expect(section.isSectionHeading, section.id).toBe(true)
  })

  it('passes no emblem through any heading', () => {
    for (const file of [
      'section-heading/types.ts',
      'about/about-section-title.astro',
      'about/about-creators.astro',
      'entity-page/entity-section.astro',
      'content-page/content-page.astro',
      'content-page/content-section.astro',
      'prose/types.ts',
    ])
      expect(read(`shared/components/${file}`), file).not.toMatch(
        /emblem(Phone)?\??[=:}]/
      )
    for (const file of ['constants.ts', 'util.ts'])
      expect(
        existsSync(join(src, 'shared/components/section-heading', file))
      ).toBe(false)
  })
})
