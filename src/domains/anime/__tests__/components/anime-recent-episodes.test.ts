// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import {
  agoLabel,
  showRecentEpisodes,
} from '@anime/components/anime-landing/recent-episodes'

const NOW = Date.parse('2026-12-27T12:00:00Z')
const HOUR = 3_600_000

const card = (at: number, episode: number) =>
  `<li data-at="${at}" data-episode="${episode}">
    <p data-card-part="meta">Episode ${episode} · JST</p></li>`

beforeEach(() => {
  document.body.innerHTML = `<div data-recent-episodes><section>
    <p data-recent-count>0 in 24 h</p>
    <ul>${card(NOW + HOUR, 9)}${card(NOW - 7 * HOUR, 8)}
    ${card(NOW - 25 * HOUR, 7)}</ul></section></div>`
})

describe('agoLabel', () => {
  it('counts minutes under an hour and hours after', () => {
    expect(agoLabel(NOW - 30_000, NOW)).toBe('Just now')
    expect(agoLabel(NOW - 25 * 60_000, NOW)).toBe('25 min ago')
    expect(agoLabel(NOW - 7.9 * HOUR, NOW)).toBe('7 h ago')
  })
})

describe('showRecentEpisodes', () => {
  it('shows what aired in the last day, with its age and count', () => {
    showRecentEpisodes(NOW)

    const rows = [...document.querySelectorAll('li')]
    expect(rows.map((row) => row.hidden)).toEqual([true, false, true])
    expect(rows[1].textContent?.trim()).toBe('Episode 8 · 7 h ago')
    expect(document.querySelector('[data-recent-count]')?.textContent).toBe(
      '1 in 24 h'
    )
  })

  it('hides the whole section when nothing aired', () => {
    showRecentEpisodes(NOW + 100 * HOUR)

    const root = document.querySelector<HTMLElement>('[data-recent-episodes]')
    expect(root?.hidden).toBe(true)
  })
})
