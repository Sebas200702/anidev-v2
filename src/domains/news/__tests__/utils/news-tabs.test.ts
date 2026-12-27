import { describe, expect, it } from 'vitest'
import { NEWS_STORY_TYPES } from '@db/schemas/news-story'
import { NEWS_TABS, newsTabOf, parseNewsTab } from '@news/utils/news-tabs'

describe('newsTabOf', () => {
  it.each([
    ['announcement', 'anime', 'announcements'],
    ['date', 'anime', 'dates'],
    ['trailer', 'anime', 'trailers'],
    ['cast', 'anime', 'staff'],
    ['music', 'music', 'music'],
    ['industry', null, 'industry'],
    ['interview', 'staff', 'industry'],
    ['obituary', null, 'industry'],
    ['other', null, 'industry'],
  ] as const)('%s about %s goes to %s', (type, entity, tab) => {
    expect(newsTabOf(type, entity)).toBe(tab)
  })

  it('puts any story about a manga or magazine under Manga', () => {
    expect(newsTabOf('obituary', 'manga')).toBe('manga')
    expect(newsTabOf('announcement', 'magazine')).toBe('manga')
  })

  it('gives every story type one listed tab', () => {
    const ids: string[] = NEWS_TABS.map((tab) => tab.id)
    for (const type of NEWS_STORY_TYPES) {
      expect(ids).toContain(newsTabOf(type, null))
    }
  })
})

describe('parseNewsTab', () => {
  it('reads no value as All and refuses unknown ones', () => {
    expect(parseNewsTab(null)).toBe('all')
    expect(parseNewsTab('trailers')).toBe('trailers')
    expect(parseNewsTab('gossip')).toBeUndefined()
  })
})
