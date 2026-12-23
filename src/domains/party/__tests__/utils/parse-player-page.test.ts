/**
 * @module domains/party/__tests__/utils/parse-player-page.test
 */
import {
  PLAYER_PAGE_PATTERN,
  parsePlayerPage,
} from '@party/utils/parse-player-page'
import { describe, expect, it } from 'vitest'

const PAGES = {
  '/anime/52991/episode/3': 'episode:52991:3',
  '/anime/52991/episode/3/': 'episode:52991:3',
  '/manga/13/chapter/881': 'manga:881',
  '/manga/13/chapter/n12.5': 'manga:n12.5',
  '/music/12476/anytime-anywhere': 'music:12476',
  '/music/12476': 'music:12476',
}
const OTHERS = [
  '/',
  '/anime/52991/sousou-no-frieren',
  '/anime/52991/sousou-no-frieren/episodes',
  '/manga/13/one-piece/chapters',
  '/search/music',
  '/party/ABCDEFGH',
]

describe('parsePlayerPage', () => {
  it('knows what every playback page plays', () => {
    for (const [path, resourceId] of Object.entries(PAGES))
      expect(parsePlayerPage(path)?.resourceId).toBe(resourceId)
  })

  it('leaves every other page alone', () => {
    for (const path of OTHERS) expect(parsePlayerPage(path)).toBeUndefined()
  })

  it('gives the script before the paint the same answer', () => {
    const pattern = new RegExp(PLAYER_PAGE_PATTERN)
    for (const path of Object.keys(PAGES)) expect(pattern.test(path)).toBe(true)
    for (const path of OTHERS) expect(pattern.test(path)).toBe(false)
  })
})
