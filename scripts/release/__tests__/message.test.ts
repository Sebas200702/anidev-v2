import { describe, expect, it } from 'vitest'
import { columnBox } from '@seo/services/og-image/template/column'
import { detailSlot } from '@seo/services/og-image/template/slot'
import { bannerCard, renderBanner } from '@scripts/release/discord/banner'
import { buildMessage } from '@scripts/release/discord/message'
import { parseReleaseNotes } from '@scripts/release/discord/notes'
import { BODY, REPO, release } from './support/fixtures'

const notes = parseReleaseNotes(BODY)

describe('buildMessage', () => {
  it('builds the embed, the link buttons and blocks mentions', () => {
    const payload = buildMessage(release(), notes, 'banner.png')
    expect(payload.username).toBe('AniDev Releases')
    expect(payload.avatar_url).toBe('https://anidev.app/discord-avatar.png')
    expect(payload.allowed_mentions).toEqual({ parse: [] })
    expect(payload.flags).toBeUndefined()
    expect(payload.attachments).toEqual([
      { id: 0, filename: 'banner.png', description: 'AniDev v0.76.0' },
    ])
    expect(payload.embeds).toHaveLength(1)
    expect(payload.embeds[0]).toMatchObject({
      title: 'AniDev v0.76.0',
      url: release().url,
      color: 0x1858cf,
      image: { url: 'attachment://banner.png' },
      footer: { text: 'anidev.app' },
      timestamp: '2026-12-25T16:18:42Z',
    })
    expect(payload.embeds[0]?.description).toContain('✨ New')
    expect(payload.components).toEqual([
      {
        type: 1,
        components: [
          {
            type: 2,
            style: 5,
            label: 'Open AniDev',
            url: 'https://anidev.app',
          },
          { type: 2, style: 5, label: 'Release notes', url: release().url },
          { type: 2, style: 5, label: 'Source code', url: REPO },
        ],
      },
    ])
  })
})

describe('banner', () => {
  it('shows version, date and only the non-zero counts', () => {
    const card = bannerCard(release(), {
      breaking: [],
      features: ['a', 'b', 'c'],
      fixes: [],
      performance: ['d'],
    })
    expect(card).toMatchObject({
      kicker: 'New release',
      title: 'v0.76.0',
      subtitle: 'December 25, 2026',
      genres: ['3 new', '1 faster'],
      shape: 'brand',
    })
  })

  it.each([1, 12, 99, 999])(
    'keeps the four chips visible with %i entries per group',
    (count) => {
      const list = Array.from({ length: count }, () => 'a')
      const card = bannerCard(release(), {
        breaking: list,
        features: list,
        fixes: list,
        performance: list,
      })
      const row = detailSlot(card, columnBox(card).width)
      const drawn = [row?.props.children].flat().filter(Boolean)
      expect(card.genres).toHaveLength(4)
      expect(drawn).toHaveLength(4)
    }
  )

  it('keeps the full labels while they fit', () => {
    const card = bannerCard(release(), notes)
    expect(card.genres).toEqual(['1 breaking', '1 new', '1 fixed', '1 faster'])
  })

  it('renders a 1200x630 PNG', async () => {
    const png = await renderBanner(bannerCard(release(), notes))
    expect(png.subarray(1, 4).toString()).toBe('PNG')
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
  })
})
