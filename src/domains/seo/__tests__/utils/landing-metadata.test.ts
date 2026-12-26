import { describe, expect, it } from 'vitest'
import { getLandingMetadata, LANDING_PATHS } from '@seo/utils/landing-metadata'

describe('getLandingMetadata', () => {
  it('gives each landing its own title, description and canonical', () => {
    const all = LANDING_PATHS.map((path) =>
      getLandingMetadata(path, 'https://anidev.app')
    )

    expect(all.map((meta) => meta.url)).toEqual([
      'https://anidev.app/anime',
      'https://anidev.app/manga',
      'https://anidev.app/music',
      'https://anidev.app/calendar',
    ])
    expect(new Set(all.map((meta) => meta.title)).size).toBe(4)
    expect(new Set(all.map((meta) => meta.description)).size).toBe(4)
    for (const meta of all) expect(meta.title).toMatch(/AniDev$/)
  })

  it('ignores a trailing slash of the base', () => {
    expect(getLandingMetadata('/anime', 'https://anidev.app/').url).toBe(
      'https://anidev.app/anime'
    )
  })
})
