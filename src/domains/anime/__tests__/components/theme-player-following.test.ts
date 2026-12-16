// @vitest-environment happy-dom
/**
 * Tests for the songs that follow a clicked theme card.
 *
 * @module domains/anime/__tests__/components/theme-player-following
 */
import { getFollowingThemes } from '@anime/components/theme-player/list-following'
import { describe, expect, it } from 'vitest'

const card = (id: number) =>
  `<li><a data-theme-play="/media/music/${id}/audio" data-theme-title="S${id}"></a></li>`

describe('getFollowingThemes', () => {
  it('returns the songs after the clicked one, in order, without repeats', () => {
    document.body.innerHTML = `<ol>${[1, 2, 3, 3, 4].map(card).join('')}</ol>`
    const buttons = document.querySelectorAll<HTMLElement>('[data-theme-play]')
    const following = getFollowingThemes(buttons[1] as HTMLElement)
    expect(following.map((item) => item.title)).toEqual(['S3', 'S4'])
  })

  it('is empty for the last song', () => {
    document.body.innerHTML = `<ol>${[1, 2].map(card).join('')}</ol>`
    const buttons = document.querySelectorAll<HTMLElement>('[data-theme-play]')
    expect(getFollowingThemes(buttons[1] as HTMLElement)).toEqual([])
  })
})
